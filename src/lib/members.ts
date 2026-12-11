export type MemberProfile = {
	id: string;
	name: string;
	image?: string;
	country: string;
	resident: boolean;
	volunteered: boolean;
	interests: string[];
};

/** Ways to group the member cloud: a label per member. */
export const GROUPINGS: Record<string, (m: MemberProfile) => string> = {
	Everyone: () => 'Remember members',
	Country: (m) => m.country,
	'Been here': (m) => (m.volunteered ? 'Volunteered at Essência' : 'Not yet visited'),
	'Lives here': (m) => (m.resident ? 'Lives at Essência' : 'Lives elsewhere'),
	Interest: (m) => m.interests[0] ?? 'Open to all'
};

const NAMES =
	'Ana Lucas Mia Tomás Lena Pieter Sofia Jonas Inês Mateo Clara Finn Leonor Elias Maya Noah Ella David Rita Oskar Nadine Simona Østein Julia Rafael Amara Leo Hanna Bruno Zoe Miguel Luisa Theo Carla Kai Marta Felix Nora Diego Ida'.split(' ');
const COUNTRIES = ['Portugal', 'Germany', 'Netherlands', 'Spain', 'Norway', 'Brazil', 'United Kingdom'];
const INTERESTS = ['Permaculture', 'Yoga', 'Breathwork', 'Meditation', 'Community life', 'Healing'];

// shortcut: invented placeholder members until profiles hold country, residency, volunteering and interests.
export const PLACEHOLDER_MEMBERS: MemberProfile[] = NAMES.map((name, i) => ({
	id: `m${i}`,
	name,
	// Skewed towards Portugal and Germany so groups differ in size, like a real community.
	country: COUNTRIES[[0, 0, 1, 0, 2, 1, 3, 0, 4, 1, 5, 6][i % 12]],
	resident: i % 7 === 0,
	volunteered: i % 3 === 0 || i % 7 === 0,
	interests: [INTERESTS[(i * 5) % 13 % INTERESTS.length], INTERESTS[(i + 2) % INTERESTS.length]]
}));
