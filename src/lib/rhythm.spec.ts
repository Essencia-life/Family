import { describe, expect, it } from 'vitest';
import { rhythm } from './rhythm';

describe('rhythm', () => {
	it('builds the month calendar and counts practice days, not videos', () => {
		const now = Date.UTC(2026, 10, 26, 10); // Thursday
		const r = rhythm(['2026-11-26', '2026-11-26', '2026-11-24', '2026-10-31'], now);
		expect(r.month).toBe('November');
		expect(r.lead).toBe(6); // 1 Nov 2026 is a Sunday
		expect(r.cells).toHaveLength(30);
		expect(r.cells[25]).toMatchObject({ on: true, today: true });
		expect(r.cells[26].future).toBe(true);
		expect(r.recent.filter((d) => d.on)).toHaveLength(2);
		expect(r.recent[13]).toMatchObject({ on: true, today: true });
		expect(r.thisMonth).toBe(2);
		expect(r.total).toBe(3);
		expect(r.milestones.filter((x) => x.reached).map((x) => x.n)).toEqual([1]);
	});
});
