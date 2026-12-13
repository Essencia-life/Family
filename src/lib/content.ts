// Look of the placeholder artwork, per practice type. Shared by server and browser.
export const PRACTICE_TYPES = ['Yoga', 'Breathwork', 'Qi Gong', 'Meditation', 'Movement'] as const;
export const THREAD_CATEGORIES = ['New moon reflections', 'Practice', 'Community life', 'Permaculture', 'Eco-village'] as const;

const forumDots = [0, 1, 2, 3, 4, 5, 6, 7]
	.map(
		(i) =>
			`<circle cx="${160 + 62 * Math.cos((i * Math.PI) / 4)}" cy="${100 + 62 * Math.sin((i * Math.PI) / 4)}" r="9" fill="rgba(252,250,244,.55)"/>`
	)
	.join('');

const HILLS =
	'<path d="M0,165 Q80,135 160,158 T320,148 V200H0Z" style="fill:rgb(var(--art-hill) / .28)"/><path d="M0,185 Q100,165 200,182 T320,176 V200H0Z" style="fill:rgb(var(--art-hill) / .28)"/>';

const art: Record<string, { colors: [string, string]; svg: string }> = {
	Yoga: {
		colors: ['#3A4B39', '#8a6b45'],
		svg: '<circle cx="160" cy="70" r="16" fill="rgba(252,250,244,.5)"/><path d="M60,170 Q160,40 260,170" stroke="rgba(252,250,244,.45)" stroke-width="5" fill="none"/>'
	},
	Breathwork: {
		colors: ['#1f3a44', '#6fa3b2'],
		svg: '<circle cx="160" cy="100" r="22" fill="rgba(252,250,244,.4)"/><circle cx="160" cy="100" r="46" fill="none" stroke="rgba(252,250,244,.3)" stroke-width="3"/><circle cx="160" cy="100" r="72" fill="none" stroke="rgba(252,250,244,.2)" stroke-width="3"/>'
	},
	'Qi Gong': {
		colors: ['#4a3820', '#C4922A'],
		svg: '<path d="M30,120 C90,40 140,170 200,90 S280,70 300,100" stroke="rgba(252,250,244,.5)" stroke-width="5" fill="none"/><path d="M30,150 C90,80 140,190 200,120 S280,110 300,130" stroke="rgba(252,250,244,.28)" stroke-width="4" fill="none"/>'
	},
	Meditation: {
		colors: ['#16201a', '#677652'],
		svg: '<circle cx="160" cy="105" r="34" fill="rgba(255,230,180,.55)"/><circle cx="160" cy="105" r="56" fill="rgba(255,230,180,.14)"/>'
	},
	Movement: {
		colors: ['#60482F', '#c9ad7d'],
		svg: '<path d="M40,150 L90,60 L140,150 L190,60 L240,150 L290,60" stroke="rgba(252,250,244,.45)" stroke-width="5" fill="none" stroke-linejoin="round"/>'
	},
	Forum: {
		colors: ['#0c1822', '#4A7B8A'],
		svg: '<circle cx="160" cy="100" r="62" fill="none" stroke="rgba(252,250,244,.25)" stroke-width="3"/>' + forumDots
	}
};

// Light strokes become the theme's ink colour, so the artwork reads on pastel (light) and on deep (dark) backgrounds.
const themed = (svg: string) => svg.replace(/(fill|stroke)="rgba\(252,250,244,([.\d]+)\)"/g, 'style="$1:rgb(var(--art-ink) / $2)"');
export const ART = Object.fromEntries(Object.entries(art).map(([k, a]) => [k, { ...a, svg: themed(a.svg) + HILLS }]));

export const COURSE_SVG =
	'<circle cx="240" cy="62" r="44" fill="rgba(255,230,180,.16)"/><circle cx="240" cy="62" r="22" fill="rgba(255,230,180,.6)"/><path d="M0,150 Q80,100 160,140 T320,120 L320,200 L0,200Z" style="fill:rgb(var(--art-hill) / .22)"/><path d="M0,180 Q100,150 200,175 T320,165 L320,200 L0,200Z" style="fill:rgb(var(--art-hill) / .25)"/>';

const soft = (c: string) => `color-mix(in srgb, ${c} var(--art-mix), var(--art-base))`;
/** Pastel in the light theme, the deep original colours in the dark one (night: always deep). */
export const gradient = ([a, b]: readonly string[], night = false) =>
	night ? `background:linear-gradient(160deg,${a},${b})` : `background:linear-gradient(160deg,${soft(a)},${soft(b)})`;
export const percent = (done: number, total: number) => (total ? Math.round((done / total) * 100) : 0);

/** "Monday 30 November, 08:00" in Lisbon time. */
export const formatSession = (iso: string) =>
	new Date(iso).toLocaleString('en-GB', {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		hour: '2-digit',
		minute: '2-digit',
		timeZone: 'Europe/Lisbon'
	});

/** Today's date in Lisbon (YYYY-MM-DD), to compare with `published_on`. */
export const lisbonToday = (now = Date.now()) => new Date(now).toLocaleDateString('en-CA', { timeZone: 'Europe/Lisbon' });
