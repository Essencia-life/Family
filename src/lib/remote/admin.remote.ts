import { error, invalid, redirect } from '@sveltejs/kit';
import { command, form, query } from '$app/server';
import * as v from 'valibot';
import { parseRow, RESOURCES } from '#lib/admin.ts';
import { db, must } from '#lib/server/db.ts';
import { avatarUrl } from '#lib/members.ts';
import { isMaintainer, requireMaintainer } from '#lib/server/guard.ts';
import { toSuggestion, videoIdFromLink, type Suggestion } from '#lib/youtubeImport.ts';
import { YOUTUBE_API_KEY, YOUTUBE_CHANNEL_ID } from '$app/env/private';
import { getThreads } from './community.remote.ts';

const table = v.picklist(Object.keys(RESOURCES));
const ref = v.object({ table, key: v.pipe(v.string(), v.nonEmpty()) });

export const listRows = query(table, async (name) => {
	await requireMaintainer();
	const r = RESOURCES[name];
	const video = r.fields.some((f) => f.name === 'video_id') ? ['video_provider', 'video_id'] : [];
	const columns = [...new Set([r.key, ...r.columns, ...video, ...(r.parent ? [r.parent.column] : [])])];
	let q = db.from(name).select(columns.join(', '));
	for (const o of r.order) q = q.order(o.column, { ascending: o.ascending });
	// The key travels with each row: while the next table loads, the page still shows the old rows.
	return (must(await q) as unknown as Record<string, unknown>[]).map((row) => ({ key: String(row[r.key]), row }));
});

export const getRow = query(ref, async ({ table, key }) => {
	await requireMaintainer();
	const row = must(await db.from(table).select('*').eq(RESOURCES[table].key, key).maybeSingle());
	if (!row) error(404, 'Not found');
	return row as Record<string, unknown>;
});

/** Creates a row, or updates the one named by `_key`. The key itself never changes (other tables point to it). */
export const saveRow = form('unchecked', async (input: Record<string, unknown>) => {
	await requireMaintainer();
	const name = v.parse(table, input._table);
	const r = RESOURCES[name];
	const { row, issues } = parseRow(r, input);
	if (issues.length) invalid(...issues);

	const original = typeof input._key === 'string' ? input._key : '';
	if (original) delete row[r.key];
	const { error: e } = original
		? await db.from(name).update(row).eq(r.key, original)
		: await db.from(name).insert(row);
	if (e?.code === '23505') invalid('An entry with this key already exists');
	if (e?.code === '23503') invalid('This points to something that does not exist (check the course slug)');
	if (e) throw e;
	redirect(303, `/admin/${r.parent?.table ?? name}`);
});

export const deleteRow = command(ref, async ({ table, key }) => {
	await requireMaintainer();
	must(await db.from(table).delete().eq(RESOURCES[table].key, key));
	await listRows(table).refresh();
});

/** Moves a child row (e.g. a lesson) one place up or down among its siblings, renumbering them 1..n. */
export const moveRow = command(v.object({ ...ref.entries, by: v.picklist([-1, 1]) }), async ({ table, key, by }) => {
	await requireMaintainer();
	const r = RESOURCES[table];
	if (!r.parent) error(400, 'Only nested entries can be moved');
	const row = must(await db.from(table).select(r.parent.column).eq(r.key, key).single()) as unknown as Record<string, unknown>;
	const siblings = must(
		await db.from(table).select(`${r.key}, position`).eq(r.parent.column, row[r.parent.column]).order('position').order(r.key)
	) as unknown as Record<string, unknown>[];
	const keys = siblings.map((s) => String(s[r.key]));
	const i = keys.indexOf(key);
	const j = i + by;
	if (j < 0 || j >= keys.length) return;
	[keys[i], keys[j]] = [keys[j], keys[i]];
	const position = new Map(siblings.map((s) => [String(s[r.key]), s.position]));
	const changed = keys.filter((k, n) => position.get(k) !== n + 1);
	// (parent, position) is unique: park the moved rows on negative positions first.
	for (const sign of [-1, 1]) {
		const updates = changed.map((k) => db.from(table).update({ position: sign * (keys.indexOf(k) + 1) }).eq(r.key, k));
		for (const result of await Promise.all(updates)) must(result);
	}
	await listRows(table).refresh();
});

/** Exchange moderation. Deleting a post also deletes its replies (on delete cascade). */
export const deletePost = command(v.object({ kind: v.picklist(['threads', 'replies']), id: v.pipe(v.string(), v.uuid()) }), async ({ kind, id }) => {
	await requireMaintainer();
	must(await db.from(kind).delete().eq('id', id));
	await getThreads().refresh();
});

/** Every account, unfiltered: team accounts and members who hid themselves included. */
export const getAllMembers = query(async () => {
	await requireMaintainer();
	// shortcut: reads everyone in one go (Supabase caps a query at 1000 rows); page it when the community outgrows that.
	const [users, profiles] = await Promise.all([
		db.schema('next_auth').from('users').select('id, name, email, image'),
		db.from('profiles').select('user_id, country, visited, interests, show_in_overview, show_practices, show_moon')
	]);
	const byUser = new Map(must(profiles).map((p) => [p.user_id, p]));
	return must(users)
		.map((u) => ({ ...u, image: avatarUrl(u.id, u.image), team: isMaintainer(u.email), profile: byUser.get(u.id) }))
		.sort((a, b) => (a.name ?? a.email ?? '').localeCompare(b.name ?? b.email ?? ''));
});

const youtube = async (path: string, params: Record<string, string>) => {
	const res = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams({ ...params, key: YOUTUBE_API_KEY! })}`);
	if (!res.ok) error(502, `YouTube: ${(await res.json().catch(() => null))?.error?.message ?? res.status}`);
	return res.json();
};

/** Public uploads of the YouTube channel that are not a practice yet, ready to prefill the form. The import is off without an API key. */
export const getYoutubeSuggestions = query(async (): Promise<{ configured: boolean; videos: Suggestion[] }> => {
	await requireMaintainer();
	const channel = YOUTUBE_CHANNEL_ID;
	if (!YOUTUBE_API_KEY) return { configured: false, videos: [] };
	if (!channel) return { configured: true, videos: [] };
	// The channel setting is a channel id (UC…) or a handle (@name). The uploads playlist can be missing (404) even for a valid channel, so search instead.
	const found = await youtube('channels', { part: 'id', ...(channel.startsWith('@') ? { forHandle: channel } : { id: channel }) });
	const channelId = found.items?.[0]?.id;
	if (!channelId) error(502, `YouTube: channel "${channel}" not found. Use its id (UC…) or handle (@name).`);
	const list = await youtube('search', { part: 'id', channelId, type: 'video', order: 'date', maxResults: '25' });
	const ids: string[] = list.items.map((i: { id: { videoId: string } }) => i.id.videoId);
	if (!ids.length) return { configured: true, videos: [] };
	const [details, known] = await Promise.all([
		youtube('videos', { part: 'snippet,contentDetails', id: ids.join(',') }),
		db.from('practices').select('video_id').in('video_id', ids)
	]);
	const have = new Set(must(known).map((p) => p.video_id));
	return { configured: true, videos: details.items.map(toSuggestion).filter((s: Suggestion) => !have.has(s.video_id)) };
});

/** One video by link or id. Works for unlisted videos too, which no list shows. */
export const getYoutubeVideo = query(v.pipe(v.string(), v.maxLength(300)), async (link): Promise<Suggestion> => {
	await requireMaintainer();
	const id = videoIdFromLink(link);
	if (!id) error(400, 'This is not a YouTube link or video id');
	const found = await youtube('videos', { part: 'snippet,contentDetails', id });
	if (!found.items?.[0]) error(404, 'YouTube has no video with this id, or it is private');
	return toSuggestion(found.items[0]);
});
