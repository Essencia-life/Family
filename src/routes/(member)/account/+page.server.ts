import { fail, redirect } from '@sveltejs/kit';
import { db, must } from '#lib/server/db.ts';
import { stripe } from '#lib/server/stripe.ts';
import { signOut } from '../../../auth.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	// One click logs out: a POST to this action skips Auth.js's confirmation page.
	logout: signOut,
	// Stripe's own page to cancel, switch plan or change the card.
	portal: async ({ locals, url }) => {
		const id = (await locals.auth())?.user?.id;
		if (!id) redirect(303, '/login?callbackUrl=/account');
		const m = must(await db.from('memberships').select('stripe_customer_id').eq('user_id', id).maybeSingle());
		if (!m?.stripe_customer_id) redirect(303, '/account');
		let portal;
		try {
			portal = await stripe().billingPortal.sessions.create({ customer: m.stripe_customer_id, return_url: `${url.origin}/account` });
		} catch (e) {
			console.error('Customer portal failed', e);
			return fail(502, { portalError: e instanceof Error ? e.message : 'Stripe did not open the portal' });
		}
		redirect(303, portal.url);
	}
};
