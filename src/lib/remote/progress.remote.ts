import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { db, must } from '#lib/server/db.ts';
import { requireMember } from '#lib/server/guard.ts';
import { lisbonDay, rhythm } from '#lib/rhythm.ts';
import { getCourse, getCourses, getLibrary, getPractice, getPractices } from './content.remote.ts';

/** The member's practice days (a day counts once, however many videos), this month's calendar and their most practised videos. */
export const getRhythm = query(async () => {
	const member = await requireMember();
	const rows = must(await db.from('practised').select('practice_id, day').eq('user_id', member.id));
	const times = new Map<string, number>();
	for (const r of rows) times.set(r.practice_id, (times.get(r.practice_id) ?? 0) + 1);
	const library = await getLibrary();
	const favourites = library
		.filter((p) => (times.get(p.id) ?? 0) > 1)
		.sort((a, b) => times.get(b.id)! - times.get(a.id)!)
		.slice(0, 3)
		.map((p) => ({ ...p, times: times.get(p.id)! }));
	return { ...rhythm(rows.map((r) => r.day)), favourites };
});

/** `done`: practised today (once a day per video); otherwise take today's mark back. */
export const setPractised = command(
	v.object({ id: v.pipe(v.string(), v.uuid()), done: v.boolean() }),
	async ({ id, done }) => {
		const member = await requireMember();
		const row = { user_id: member.id, practice_id: id, day: lisbonDay() };
		must(
			done
				? await db.from('practised').upsert(row, { onConflict: 'user_id,practice_id,day', ignoreDuplicates: true })
				: await db.from('practised').delete().match(row)
		);
		await getPractices().refresh();
		await getLibrary().refresh();
		await getPractice(id).refresh();
		await getRhythm().refresh();
	}
);

export const setLessonDone = command(
	v.object({ slug: v.string(), lessonId: v.pipe(v.string(), v.uuid()), done: v.boolean() }),
	async ({ slug, lessonId, done }) => {
		const member = await requireMember();
		const lesson = must(
			await db.from('lessons').select('id').eq('id', lessonId).eq('course_slug', slug).maybeSingle()
		);
		if (!lesson) error(404, 'Lesson not found');
		const row = { user_id: member.id, lesson_id: lessonId };
		must(
			done
				? await db.from('lesson_progress').upsert(row, { ignoreDuplicates: true })
				: await db.from('lesson_progress').delete().match(row)
		);
		await getCourse(slug).refresh();
		await getCourses().refresh();
	}
);
