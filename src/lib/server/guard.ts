import { error } from '@sveltejs/kit';
import { getRequestEvent } from '$app/server';
import { MAINTAINER_DOMAINS, STRIPE_SECRET_KEY } from '$app/env/private';
import { db, must } from './db.ts';

export type Member = { id: string; name: string; email: string; maintainer: boolean };

/** Accounts on the team's email domains maintain the content. Login (magic link or Google) proves the address. */
export function isMaintainer(email: string | null | undefined) {
	const domain = email?.split('@').pop()?.toLowerCase();
	return !!domain && MAINTAINER_DOMAINS.includes(domain);
}

/** Payments are on once a Stripe key is set. Until then every signed-in person is a member. */
export const PAYMENTS = !!STRIPE_SECRET_KEY;

/** Maintainers and people with an active (or past due, so a failed card does not lock them out at once) membership. */
export async function hasAccess(userId: string, email: string | null | undefined) {
	if (!PAYMENTS || isMaintainer(email)) return true;
	const m = must(await db.from('memberships').select('status').eq('user_id', userId).maybeSingle());
	return m?.status === 'active' || m?.status === 'past_due';
}

/** Throws 401 unless someone is signed in. Only for account and billing; everything else uses requireMember. */
export async function requireUser(): Promise<Member> {
	const session = await getRequestEvent().locals.auth();
	const user = session?.user;
	if (!user?.id) error(401, 'Please sign in');
	return {
		id: user.id,
		name: user.name || user.email?.split('@')[0] || 'Member',
		email: user.email ?? '',
		maintainer: isMaintainer(user.email)
	};
}

/** Throws 401 unless a member is signed in, 403 without a membership. Call it first in every member-only remote function. */
export async function requireMember(): Promise<Member> {
	const member = await requireUser();
	if (!(await hasAccess(member.id, member.email))) error(403, 'A membership is needed');
	return member;
}

/** Throws 403 unless the signed-in person is a maintainer. Call it first in every admin remote function. */
export async function requireMaintainer(): Promise<Member> {
	const member = await requireMember();
	if (!member.maintainer) error(403, 'Only maintainers can do this');
	return member;
}
