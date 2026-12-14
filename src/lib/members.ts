export type MemberProfile = {
	id: string;
	name: string;
	image?: string | null;
	/** ISO 3166 code, empty when not shared. */
	country: string;
	/** How this member has been at Essência, empty when not (yet). */
	visited: string;
	interests: string[];
	/** Practices done, or null when the member keeps them private. */
	practised: number | null;
	/** Announced to come to the next new moon circle (false when not announced or private). */
	coming: boolean;
};

/** The ways to have been at Essência (the keys are stored in profiles.visited). */
export const VISITS: Record<string, string> = {
	resident: 'Lives here',
	volunteer: 'As a volunteer',
	guest: 'As a guest',
	participant: 'As an event or retreat participant'
};

export const INTERESTS = ['Permaculture', 'Yoga', 'Breathwork', 'Meditation', 'Community life', 'Healing'] as const;

// shortcut: a curated list of likely home countries instead of all ~250; add codes when a member asks.
export const COUNTRIES = [
	'PT', 'DE', 'NL', 'ES', 'NO', 'BR', 'GB', 'FR', 'IT', 'AT', 'CH', 'BE', 'DK', 'SE', 'FI', 'IE', 'PL', 'CZ', 'HU', 'GR',
	'RO', 'BG', 'HR', 'SI', 'LT', 'LV', 'EE', 'UA', 'US', 'CA', 'MX', 'AR', 'CO', 'CL', 'ZA', 'AU', 'NZ', 'IN', 'JP', 'IL'
];

const regions = new Intl.DisplayNames('en', { type: 'region' });
export const countryName = (code: string) => (code ? (regions.of(code) ?? code) : '');

/** An uploaded photo is a storage key. Anything else (the photo Google adds at login, say) is a URL the member did not choose here. */
export const isUpload = (image?: string | null): image is string => !!image && !/^https?:\/\//.test(image);

/** Where the browser loads a member's photo: only uploaded photos, through /avatar (members only). The key in `v` is new for every upload, so caches never show an old photo. */
export const avatarUrl = (id: string, image?: string | null) => (isUpload(image) ? `/avatar/${id}?v=${encodeURIComponent(image)}` : null);

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? '';

/** Ways to group the member cloud: a label per member. */
export const GROUPINGS: Record<string, (m: MemberProfile) => string> = {
	Everyone: () => 'Remember members',
	Country: (m) => countryName(m.country) || 'Not shared',
	Visited: (m) => VISITS[m.visited] ?? 'Not yet visited',
	Interest: (m) => m.interests[0] ?? 'Open to all',
	'Next new moon': (m) => (m.coming ? 'Coming to the new moon' : 'Not announced')
};
