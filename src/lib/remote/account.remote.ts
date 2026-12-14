import { form, query } from '$app/server';
import * as v from 'valibot';
import { COUNTRIES, INTERESTS, VISITS, avatarUrl } from '#lib/members.ts';
import { db, must } from '#lib/server/db.ts';
import { requireMember } from '#lib/server/guard.ts';

export const getAccount = query(async () => {
	const member = await requireMember();
	const membership = must(
		await db.from('memberships').select('plan, status, renews_on').eq('user_id', member.id).maybeSingle()
	);
	const [user, profile] = await Promise.all([
		db.schema('next_auth').from('users').select('image').eq('id', member.id).single(),
		db.from('profiles').select('country, visited, interests, show_in_overview, show_practices, show_moon').eq('user_id', member.id).maybeSingle()
	]);
	return { ...member, image: avatarUrl(member.id, must(user).image), membership, profile: must(profile) };
});

export const updateName = form(
	v.object({ name: v.pipe(v.string(), v.trim(), v.nonEmpty('Please enter your name'), v.maxLength(100)) }),
	async ({ name }) => {
		const member = await requireMember();
		must(await db.schema('next_auth').from('users').update({ name }).eq('id', member.id));
		await getAccount().refresh();
		return { saved: true };
	}
);

export const updateProfile = form(
	v.object({
		country: v.picklist(['', ...COUNTRIES]),
		visited: v.picklist(['', ...Object.keys(VISITS)]),
		interests: v.optional(v.array(v.picklist(INTERESTS)), []),
		show_in_overview: v.optional(v.boolean(), false),
		show_practices: v.optional(v.boolean(), false),
		show_moon: v.optional(v.boolean(), false)
	}),
	async ({ country, visited, ...rest }) => {
		const member = await requireMember();
		must(await db.from('profiles').upsert({ user_id: member.id, country: country || null, visited: visited || null, ...rest }));
		await getAccount().refresh();
		return { saved: true };
	}
);
