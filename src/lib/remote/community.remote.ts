import { error } from '@sveltejs/kit';
import { command, form, query } from '$app/server';
import * as v from 'valibot';
import { THREAD_CATEGORIES } from '#lib/content.ts';
import { nextNewMoons } from '#lib/moon.ts';
import { avatarUrl, type MemberProfile } from '#lib/members.ts';
import { db, must } from '#lib/server/db.ts';
import { isMaintainer, requireMember } from '#lib/server/guard.ts';
import { visibleMembers } from '#lib/server/visible.ts';

const text = (max: number) => v.pipe(v.string(), v.trim(), v.nonEmpty('Please write something'), v.maxLength(max));

export const getCircles = query(async () => {
	const member = await requireMember();
	const [next, ...later] = nextNewMoons(3);
	const [rsvp, theme, others] = await Promise.all([
		db.from('circle_rsvps').select('circle_on').eq('user_id', member.id).eq('circle_on', next).maybeSingle(),
		db.from('moon_themes').select('theme, invitation, starts_at, join_url').eq('circle_on', next).maybeSingle(),
		db.from('circle_rsvps').select('user_id').eq('circle_on', next).neq('user_id', member.id)
	]);
	const coming = await visibleMembers(new Set(must(others).map((r) => r.user_id)), 'show_moon');
	return { next, later, going: !!must(rsvp), theme: must(theme), coming };
});

/** Past new moon meetings that have a recording, newest first. */
export const getMoonRecordings = query(async () => {
	await requireMember();
	return must(
		await db
			.from('moon_themes')
			.select('circle_on, theme, invitation, video_provider, video_id')
			.not('video_id', 'is', null)
			.lt('circle_on', new Date().toISOString().slice(0, 10))
			.order('circle_on', { ascending: false })
	);
});

export const getMoonRecording = query(v.string(), async (date) => {
	const recording = (await getMoonRecordings()).find((m) => m.circle_on === date);
	if (!recording) error(404, 'Recording not found');
	return recording;
});

export const setGoing = command(v.boolean(), async (going) => {
	const member = await requireMember();
	const row = { user_id: member.id, circle_on: nextNewMoons(1)[0] };
	must(
		going
			? await db.from('circle_rsvps').upsert(row, { ignoreDuplicates: true })
			: await db.from('circle_rsvps').delete().match(row)
	);
	await getCircles().refresh();
});

export const getThreads = query(async () => {
	await requireMember();
	const threads = must(
		await db
			.from('threads')
			.select('id, category, title, body, author_id, author_name, created_at, replies(id, author_id, author_name, body, created_at)')
			.order('created_at', { ascending: false })
			.order('created_at', { referencedTable: 'replies' })
	);
	// Authors show their own photo whatever their visibility settings: their name is on the post anyway.
	const ids = [...new Set(threads.flatMap((t) => [t.author_id, ...t.replies.map((r) => r.author_id)]))];
	const users = must(await db.schema('next_auth').from('users').select('id, image').in('id', ids));
	const photo = new Map(users.map((u) => [u.id, avatarUrl(u.id, u.image)]));
	return threads.map((t) => ({
		...t,
		author_image: photo.get(t.author_id) ?? null,
		replies: t.replies.map((r) => ({ ...r, author_image: photo.get(r.author_id) ?? null }))
	}));
});

export const createThread = form(
	v.object({ category: v.picklist(THREAD_CATEGORIES), title: text(200), body: text(5000) }),
	async ({ category, title, body }) => {
		const member = await requireMember();
		must(
			await db.from('threads').insert({ category, title, body, author_id: member.id, author_name: member.name })
		);
		await getThreads().refresh();
	}
);

export const replyToThread = form(
	v.object({ threadId: v.pipe(v.string(), v.uuid()), body: text(5000) }),
	async ({ threadId, body }) => {
		const member = await requireMember();
		must(
			await db
				.from('replies')
				.insert({ thread_id: threadId, body, author_id: member.id, author_name: member.name })
		);
		await getThreads().refresh();
	}
);

export const getMembers = query(async (): Promise<MemberProfile[]> => {
	await requireMember();
	// shortcut: reads everyone in one go (Supabase caps a query at 1000 rows); page it when the community outgrows that.
	const [users, profiles, practised, rsvps] = await Promise.all([
		db.schema('next_auth').from('users').select('id, name, email, image'),
		db.from('profiles').select('user_id, country, visited, interests, show_in_overview, show_practices, show_moon, deletion_requested_at'),
		db.from('practised').select('user_id'),
		db.from('circle_rsvps').select('user_id').eq('circle_on', nextNewMoons(1)[0])
	]);
	const byUser = new Map(must(profiles).map((p) => [p.user_id, p]));
	const done = new Map<string, number>();
	for (const { user_id } of must(practised)) done.set(user_id, (done.get(user_id) ?? 0) + 1);
	const coming = new Set(must(rsvps).map((r) => r.user_id));
	return must(users)
		.filter((u) => !isMaintainer(u.email)) // the team's own accounts are test users and admins
		.filter((u) => byUser.get(u.id)?.show_in_overview !== false && !byUser.get(u.id)?.deletion_requested_at) // marked for deletion: gone from the overview
		.map((u) => {
			const p = byUser.get(u.id);
			return {
				id: u.id,
				name: u.name?.trim() || 'Member',
				image: avatarUrl(u.id, u.image),
				country: p?.country ?? '',
				visited: p?.visited ?? '',
				interests: p?.interests ?? [],
				// Private settings are applied here, so hidden data never reaches the browser.
				practised: p?.show_practices === false ? null : (done.get(u.id) ?? 0),
				coming: p?.show_moon !== false && coming.has(u.id)
			};
		});
});
