// Turns YouTube uploads into suggestions that prefill the practice form. Pure functions; the fetching is in admin.remote.ts.
import { PRACTICE_TYPES } from './content.ts';

export type Suggestion = {
	video_id: string;
	title: string;
	teacher: string;
	type: string;
	minutes: number;
	description: string;
	published_on: string;
};

/** ISO 8601 duration like "PT1H2M30S" → minutes, rounded, at least 1. */
export function durationMinutes(iso: string) {
	const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
	if (!m) return 0;
	return Math.max(1, Math.round((Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0)) / 60));
}

const WITH = /\s*\bwith\s+(.+?)(\s*(?:[|(\-–—:,]|$))/i;

/** "Yoga with Pieter" → "Pieter". Empty when the title names nobody. */
export function teacherFromTitle(title: string) {
	return WITH.exec(title)?.[1] ?? '';
}

/** "Yoga with Pieter" → "Yoga": the teacher has a field of their own. */
export function titleWithoutTeacher(title: string) {
	return title.replace(WITH, '$2').trim() || title;
}

/** The practice type named in the title ("Morning Yoga with Pieter" → "Yoga"), else empty. */
export function typeFromTitle(title: string) {
	const t = title.toLowerCase();
	return PRACTICE_TYPES.find((x) => t.includes(x.toLowerCase())) ?? '';
}

type Video = {
	id: string;
	snippet: { title: string; description: string; publishedAt: string };
	contentDetails: { duration: string };
};

export const toSuggestion = (v: Video): Suggestion => ({
	video_id: v.id,
	title: titleWithoutTeacher(v.snippet.title),
	teacher: teacherFromTitle(v.snippet.title),
	type: typeFromTitle(v.snippet.title),
	minutes: durationMinutes(v.contentDetails.duration),
	description: v.snippet.description.trim().slice(0, 2000),
	published_on: v.snippet.publishedAt.slice(0, 10)
});

/** The video id from a watch, youtu.be, shorts, live or Studio link, or from a bare 11-character id. */
export function videoIdFromLink(link: string) {
	const text = link.trim();
	if (/^[\w-]{11}$/.test(text)) return text;
	if (!URL.canParse(text)) return '';
	const u = new URL(text);
	const id = u.hostname === 'youtu.be' ? u.pathname.slice(1) : u.searchParams.get('v') ?? /^\/(?:shorts|live|embed|video)\/([\w-]+)/.exec(u.pathname)?.[1] ?? '';
	return /^[\w-]{11}$/.test(id) ? id : '';
}
