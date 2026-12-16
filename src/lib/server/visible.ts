import { avatarUrl, firstName } from '#lib/members.ts';
import { db, must } from './db.ts';
import { isMaintainer } from './guard.ts';

/**
 * Who among `ids` took part, for the counters and avatar rows next to a practice or a new moon circle.
 * `total` counts everyone (the team's own test accounts aside), whatever their settings.
 * `shown` is only those who allow `flag`; the overview setting has no say here.
 */
export async function visibleMembers(ids: Set<string>, flag: 'show_practices' | 'show_moon') {
	if (!ids.size) return { total: 0, shown: [] };
	// shortcut: reads all users and profiles (Supabase caps a query at 1000 rows), like getMembers; narrow it when the community grows.
	const [users, profiles] = await Promise.all([
		db.schema('next_auth').from('users').select('id, name, email, image'),
		db.from('profiles').select('user_id, show_practices, show_moon, deletion_requested_at')
	]);
	const hidden = new Set(must(profiles).filter((p) => !p[flag] || p.deletion_requested_at).map((p) => p.user_id));
	const people = must(users).filter((u) => ids.has(u.id) && !isMaintainer(u.email));
	return {
		total: people.length,
		shown: people.filter((u) => !hidden.has(u.id)).map((u) => ({ id: u.id, name: firstName(u.name?.trim() || 'Member'), image: avatarUrl(u.id, u.image) }))
	};
}
