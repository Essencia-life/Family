import { describe, expect, it } from 'vitest';
import { titleWithoutTeacher, videoIdFromLink, durationMinutes, teacherFromTitle, typeFromTitle } from './youtubeImport';
import { isoWeek } from './content';

describe('YouTube import', () => {
	it('reads durations', () => {
		expect(durationMinutes('PT22M10S')).toBe(22);
		expect(durationMinutes('PT1H2M')).toBe(62);
		expect(durationMinutes('PT20S')).toBe(1);
		expect(durationMinutes('P0D')).toBe(0);
	});
	it('finds the teacher and the type in the title', () => {
		expect(teacherFromTitle('Yoga with Pieter')).toBe('Pieter');
		expect(teacherFromTitle('Morning Yoga with Nadine | Essência')).toBe('Nadine');
		expect(teacherFromTitle('Sunrise at the land')).toBe('');
		expect(titleWithoutTeacher('Yoga with Pieter')).toBe('Yoga');
		expect(titleWithoutTeacher('Morning Yoga with Nadine | Essência')).toBe('Morning Yoga | Essência');
		expect(titleWithoutTeacher('Sunrise')).toBe('Sunrise');
		expect(typeFromTitle('Morning Yoga with Pieter')).toBe('Yoga');
		expect(typeFromTitle('Sunrise')).toBe('');
	});
});

describe('videoIdFromLink', () => {
	it('reads the usual link forms', () => {
		for (const l of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5', 'https://youtu.be/dQw4w9WgXcQ?si=x', 'https://www.youtube.com/live/dQw4w9WgXcQ', 'https://studio.youtube.com/video/dQw4w9WgXcQ/edit', 'dQw4w9WgXcQ'])
			expect(videoIdFromLink(l)).toBe('dQw4w9WgXcQ');
		expect(videoIdFromLink('https://example.com/')).toBe('');
	});
});

describe('isoWeek', () => {
	it('counts ISO calendar weeks', () => {
		expect(isoWeek('2026-11-16')).toBe(47);
		expect(isoWeek('2026-01-01')).toBe(1);
		expect(isoWeek('2027-01-01')).toBe(53);
		expect(isoWeek('2024-12-30')).toBe(1);
	});
});
