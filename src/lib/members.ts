export type MemberProfile = {
	id: string;
	name: string;
	image?: string | null;
	/** ISO 3166 code, empty when not shared. */
	country: string;
	resident: boolean;
	volunteered: boolean;
	interests: string[];
	/** Practices done, or null when the member keeps them private. */
	practised: number | null;
	/** Announced to come to the next new moon circle (false when not announced or private). */
	coming: boolean;
};

export const INTERESTS = ['Permaculture', 'Yoga', 'Breathwork', 'Meditation', 'Community life', 'Healing'] as const;

// shortcut: a curated list of likely home countries instead of all ~250; add codes when a member asks.
export const COUNTRIES = [
	'PT', 'DE', 'NL', 'ES', 'NO', 'BR', 'GB', 'FR', 'IT', 'AT', 'CH', 'BE', 'DK', 'SE', 'FI', 'IE', 'PL', 'CZ', 'HU', 'GR',
	'RO', 'BG', 'HR', 'SI', 'LT', 'LV', 'EE', 'UA', 'US', 'CA', 'MX', 'AR', 'CO', 'CL', 'ZA', 'AU', 'NZ', 'IN', 'JP', 'IL'
];

const regions = new Intl.DisplayNames('en', { type: 'region' });
export const countryName = (code: string) => (code ? (regions.of(code) ?? code) : '');

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? '';

/** Ways to group the member cloud: a label per member. */
export const GROUPINGS: Record<string, (m: MemberProfile) => string> = {
	Everyone: () => 'Remember members',
	Country: (m) => countryName(m.country) || 'Not shared',
	'Been here': (m) => (m.volunteered ? 'Volunteered at Essência' : 'Not yet visited'),
	'Lives here': (m) => (m.resident ? 'Lives at Essência' : 'Lives elsewhere'),
	Interest: (m) => m.interests[0] ?? 'Open to all',
	'Next new moon': (m) => (m.coming ? 'Coming to the new moon' : 'Not announced')
};
