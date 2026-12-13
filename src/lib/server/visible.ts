import { firstName } from '#lib/members.ts';
import { db, must } from './db.ts';
import { isMaintainer } from './guard.ts';

/**
 * The members among `ids` that other members may see: they show themselves in the overview and allow `flag`.
 * Hidden members and the team's own accounts are left out, so they are neither listed nor counted.
 */
export async function visibleMembers(ids: Set<string>, flag: 'show_practices' | 'show_moon') {
	if (!ids.size) return [];
	// shortcut: reads all users and profiles (Supabase caps a query at 1000 rows), like getMembers; narrow it when the community grows.
	const [users, profiles] = await Promise.all([
		db.schema('next_auth').from('users').select('id, name, email, image'),
		db.from('profiles').select('user_id, show_in_overview, show_practices, show_moon')
	]);
	const hidden = new Set(must(profiles).filter((p) => !p.show_in_overview || !p[flag]).map((p) => p.user_id));
	return must(users)
		.filter((u) => ids.has(u.id) && !hidden.has(u.id) && !isMaintainer(u.email))
		.map((u) => ({ id: u.id, name: firstName(u.name?.trim() || 'Member'), image: u.image }));
}
