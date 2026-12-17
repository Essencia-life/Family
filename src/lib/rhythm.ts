export const MILESTONES = [1, 7, 21, 50, 111];

/** A date as YYYY-MM-DD in Lisbon time. */
export const lisbonDay = (t = Date.now()) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Lisbon' });

/** The current month as a calendar (weeks start on Monday) with the days practised, plus totals and milestones. `days` are YYYY-MM-DD, repeats allowed. */
export function rhythm(days: string[], now = Date.now()) {
	const set = new Set(days);
	const today = lisbonDay(now);
	const [y, m] = today.split('-').map(Number);
	const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
	const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
	const cells = Array.from({ length: count }, (_, i) => {
		const date = `${today.slice(0, 7)}-${String(i + 1).padStart(2, '0')}`;
		return { n: i + 1, on: set.has(date), today: date === today, future: date > today };
	});
	const recent = Array.from({ length: 14 }, (_, i) => ({ on: set.has(lisbonDay(now - (13 - i) * 864e5)), today: i === 13 }));
	const total = set.size;
	return {
		month: new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }),
		lead,
		cells,
		recent,
		thisMonth: cells.filter((c) => c.on).length,
		total,
		milestones: MILESTONES.map((n) => ({ n, reached: total >= n }))
	};
}
