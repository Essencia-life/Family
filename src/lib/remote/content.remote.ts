import { error } from '@sveltejs/kit';
import { query } from '$app/server';
import * as v from 'valibot';
import { isoWeek, lisbonToday } from '#lib/content.ts';
import { db, must } from '#lib/server/db.ts';
import { requireMember } from '#lib/server/guard.ts';
import { visibleMembers } from '#lib/server/visible.ts';
import { thumbnails } from '#lib/video.ts';

const PRACTICE = 'id, type, title, teacher, minutes, description, video_provider, video_id, starts_at, published_on';

/** A live stream that has not ended yet. Afterwards the practice is its recording in the library. */
const planned = (p: { starts_at: string | null; minutes: number }, now = Date.now()) =>
	!!p.starts_at && Date.parse(p.starts_at) + p.minutes * 60e3 > now;

/** Public teaser for the landing page: no videos, no descriptions. */
export const getPreview = query(async () => {
	const [practices, courses] = await Promise.all([
		db.from('practices').select('id, type, title, teacher, minutes, video_provider, video_id, published_on').or(`starts_at.is.null,starts_at.lt.${new Date().toISOString()}`).lte('published_on', lisbonToday()).order('published_on', { ascending: false }).limit(6),
		db.from('courses').select('slug, title, duration, colors, creator, lessons(count)').order('position')
	]);
	return {
		// Visitors get thumbnails through /preview, never the video ids themselves.
		practices: must(practices).map(({ video_provider, video_id, ...p }) => ({
			...p,
			week: isoWeek(p.published_on),
			thumbs: thumbnails({ video_provider, video_id }).map((t, i) => ({ ...t, url: `/preview/${p.id}/${i}` }))
		})),
		courses: must(courses).map(({ lessons, ...c }) => ({ ...c, lessonCount: lessons[0]?.count ?? 0 }))
	};
});

export const getPractices = query(async () => {
	const member = await requireMember();
	const [practices, practised] = await Promise.all([
		db.from('practices').select(PRACTICE).order('published_on', { ascending: false }),
		db.from('practised').select('practice_id, day').eq('user_id', member.id)
	]);
	const today = lisbonToday();
	const times = new Map<string, number>();
	const todayDone = new Set<string>();
	for (const r of must(practised)) {
		times.set(r.practice_id, (times.get(r.practice_id) ?? 0) + 1);
		if (r.day === today) todayDone.add(r.practice_id);
	}
	// `upcoming`: not in the library yet (publish date ahead, or a live stream that has not ended).
	return must(practices).map((p) => ({ ...p, week: isoWeek(p.published_on), practised: times.has(p.id), times: times.get(p.id) ?? 0, practisedToday: todayDone.has(p.id), planned: planned(p), upcoming: planned(p) || p.published_on > today }));
});

/** The library: uploaded practices. */
export const getLibrary = query(async () => (await getPractices()).filter((p) => !p.upcoming));

/** Planned live streams (including one running now), soonest first. */
export const getLiveSessions = query(async () =>
	(await getPractices()).filter((p) => p.planned).sort((a, b) => Date.parse(a.starts_at!) - Date.parse(b.starts_at!))
);

export const getPractice = query(v.pipe(v.string(), v.uuid()), async (id) => {
	const member = await requireMember();
	const all = await getPractices();
	const practice = all.find((p) => p.id === id);
	if (!practice) error(404, 'Practice not found');
	const library = all.filter((p) => !p.upcoming);
	const i = library.indexOf(practice);
	return { practice, practisedBy: await visibleMembers(
			new Set(must(await db.from('practised').select('user_id').eq('practice_id', id).neq('user_id', member.id)).map((r) => r.user_id)),
			'show_practices'
		), newer: i < 0 ? null : (library[i - 1] ?? null), older: i < 0 ? null : (library[i + 1] ?? null) };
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
