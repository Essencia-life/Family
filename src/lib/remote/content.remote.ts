import { error } from '@sveltejs/kit';
import { query } from '$app/server';
import * as v from 'valibot';
import { lisbonToday } from '#lib/content.ts';
import { db, must } from '#lib/server/db.ts';
import { firstName } from '#lib/members.ts';
import { isMaintainer, requireMember } from '#lib/server/guard.ts';
import { thumbnails } from '#lib/video.ts';

const PRACTICE = 'id, week, type, title, teacher, minutes, description, video_provider, video_id, starts_at, published_on';

/** A live stream that has not ended yet. Afterwards the practice is its recording in the library. */
const planned = (p: { starts_at: string | null; minutes: number }, now = Date.now()) =>
	!!p.starts_at && Date.parse(p.starts_at) + p.minutes * 60e3 > now;

/** Public teaser for the landing page: no videos, no descriptions. */
export const getPreview = query(async () => {
	const [practices, courses] = await Promise.all([
		db.from('practices').select('id, week, type, title, teacher, minutes, video_provider, video_id').or(`starts_at.is.null,starts_at.lt.${new Date().toISOString()}`).lte('published_on', lisbonToday()).order('week', { ascending: false }).order('published_on', { ascending: false }).limit(6),
		db.from('courses').select('slug, title, duration, colors, creator, lessons(count)').order('position')
	]);
	return {
		// Visitors get thumbnails through /preview, never the video ids themselves.
		practices: must(practices).map(({ video_provider, video_id, ...p }) => ({
			...p,
			thumbs: thumbnails({ video_provider, video_id }).map((t, i) => ({ ...t, url: `/preview/${p.id}/${i}` }))
		})),
		courses: must(courses).map(({ lessons, ...c }) => ({ ...c, lessonCount: lessons[0]?.count ?? 0 }))
	};
});

export const getPractices = query(async () => {
	const member = await requireMember();
	const [practices, practised] = await Promise.all([
		db.from('practices').select(PRACTICE).order('week', { ascending: false }).order('published_on', { ascending: false }),
		db.from('practised').select('practice_id').eq('user_id', member.id)
	]);
	const done = new Set(must(practised).map((p) => p.practice_id));
	const today = lisbonToday();
	// `upcoming`: not in the library yet (publish date ahead, or a live stream that has not ended).
	return must(practices).map((p) => ({ ...p, practised: done.has(p.id), planned: planned(p), upcoming: planned(p) || p.published_on > today }));
});

/** The library: uploaded practices and the recordings of past live streams. */
export const getLibrary = query(async () => (await getPractices()).filter((p) => !p.upcoming));

/** Planned live streams (including one running now), soonest first. */
export const getLiveSessions = query(async () =>
	(await getPractices()).filter((p) => p.planned).sort((a, b) => Date.parse(a.starts_at!) - Date.parse(b.starts_at!))
);

/** Other members who did this practice and let others see it (hidden members are neither listed nor counted). */
async function practisedBy(practiceId: string, selfId: string) {
	// shortcut: reads all users and profiles (Supabase caps a query at 1000 rows), like getMembers; narrow it when the community grows.
	const [done, users, profiles] = await Promise.all([
		db.from('practised').select('user_id').eq('practice_id', practiceId).neq('user_id', selfId),
		db.schema('next_auth').from('users').select('id, name, email, image'),
		db.from('profiles').select('user_id, show_in_overview, show_practices')
	]);
	const ids = new Set(must(done).map((r) => r.user_id));
	const hidden = new Set(must(profiles).filter((p) => !p.show_in_overview || !p.show_practices).map((p) => p.user_id));
	return must(users)
		.filter((u) => ids.has(u.id) && !hidden.has(u.id) && !isMaintainer(u.email))
		.map((u) => ({ id: u.id, name: firstName(u.name?.trim() || 'Member'), image: u.image }));
}

export const getPractice = query(v.pipe(v.string(), v.uuid()), async (id) => {
	const member = await requireMember();
	const all = await getPractices();
	const practice = all.find((p) => p.id === id);
	if (!practice) error(404, 'Practice not found');
	const library = all.filter((p) => !p.upcoming);
	const i = library.indexOf(practice);
	return { practice, practisedBy: await practisedBy(id, member.id), newer: i < 0 ? null : (library[i - 1] ?? null), older: i < 0 ? null : (library[i + 1] ?? null) };
});

export const getCourses = query(async () => {
	const member = await requireMember();
	const [courses, progress] = await Promise.all([
		db
			.from('courses')
			.select('slug, title, blurb, level, duration, colors, creator, lessons(id, position, video_provider, video_id)')
			.order('position')
			.order('position', { referencedTable: 'lessons' }),
		db.from('lesson_progress').select('lesson_id').eq('user_id', member.id)
	]);
	const done = new Set(must(progress).map((p) => p.lesson_id));
	return must(courses).map(({ lessons, ...c }) => ({
		...c,
		lessonCount: lessons.length,
		doneCount: lessons.filter((l) => done.has(l.id)).length,
		// The card shows the first lesson that has a video.
		video: lessons.find((l) => l.video_id) ?? null
	}));
});

export const getCourse = query(v.string(), async (slug) => {
	const member = await requireMember();
	const course = must(
		await db
			.from('courses')
			.select('slug, title, blurb, level, duration, colors, creator, creator_url, lessons(id, position, title, body, video_provider, video_id)')
			.eq('slug', slug)
			.order('position', { referencedTable: 'lessons' })
			.maybeSingle()
	);
	if (!course) error(404, 'Course not found');
	const progress = must(
		await db
			.from('lesson_progress')
			.select('lesson_id')
			.eq('user_id', member.id)
			.in('lesson_id', course.lessons.map((l) => l.id))
	);
	const done = new Set(progress.map((p) => p.lesson_id));
	return { ...course, lessons: course.lessons.map((l) => ({ ...l, done: done.has(l.id) })) };
});

export const getRecordings = query(async () => {
	await requireMember();
	return must(
		await db
			.from('recordings')
			.select('slug, title, recorded_on, minutes, description, video_provider, video_id')
			.order('recorded_on', { ascending: false })
	);
});

export const getRecording = query(v.string(), async (slug) => {
	const recording = (await getRecordings()).find((r) => r.slug === slug);
	if (!recording) error(404, 'Recording not found');
	return recording;
});
