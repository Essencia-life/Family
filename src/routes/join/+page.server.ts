import { fail, redirect } from '@sveltejs/kit';
import { STRIPE_PUBLISHABLE_KEY, STRIPE_COUPON_EARLY_MONTHLY, STRIPE_COUPON_EARLY_YEARLY, STRIPE_PRICE_MONTHLY, STRIPE_PRICE_YEARLY } from '$app/env/private';
import { EARLY_BIRD, PRICES } from '#lib/pricing.ts';
import { db } from '#lib/server/db.ts';
import { PAYMENTS, hasAccess } from '#lib/server/guard.ts';
import { stripe } from '#lib/server/stripe.ts';
import type { Actions, PageServerLoad } from './$types';

const plan = (url: URL) => (url.searchParams.get('plan') === 'monthly' ? 'monthly' : 'yearly');

async function earlyBirdLeft() {
	const { count, error } = await db.from('memberships').select('*', { count: 'exact', head: true }).eq('early_bird', true);
	if (error) throw error;
	return EARLY_BIRD && (count ?? 0) < PRICES.earlyBirdSeats;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const user = (await locals.auth())?.user;
	if (!user?.id) redirect(303, `/login?callbackUrl=${encodeURIComponent(url.pathname + url.search)}`);
	if (await hasAccess(user.id, user.email)) redirect(303, '/');
	// hasAccess is true while payments are off, so from here on they are on.
	return { plan: plan(url), earlyBird: await earlyBirdLeft() };
};

export const actions: Actions = {
	default: async ({ request, locals, url }) => {
		const user = (await locals.auth())?.user;
		if (!user?.id || !PAYMENTS) redirect(303, '/');
		const data = await request.formData();
		const chosen = data.get('plan') === 'monthly' ? 'monthly' : 'yearly';
		const code = String(data.get('code') ?? '').trim();

		let discount: { promotion_code: string } | { coupon: string } | undefined;
		let early = false;
		if (code) {
			const found = (await stripe().promotionCodes.list({ code, active: true, limit: 1 })).data[0];
			if (!found) return fail(400, { plan: chosen, code, error: 'This code is not valid.' });
			discount = { promotion_code: found.id };
		} else {
			const coupon = chosen === 'monthly' ? STRIPE_COUPON_EARLY_MONTHLY : STRIPE_COUPON_EARLY_YEARLY;
			if (coupon && (await earlyBirdLeft())) [discount, early] = [{ coupon }, true];
		}

		const session = await stripe().checkout.sessions.create({
			mode: 'subscription',
			line_items: [{ price: chosen === 'monthly' ? STRIPE_PRICE_MONTHLY : STRIPE_PRICE_YEARLY, quantity: 1 }],
			discounts: discount && [discount],
			// A free code leaves nothing to pay, so no card is asked for.
			payment_method_collection: 'if_required',
			customer_email: user.email ?? undefined,
			client_reference_id: user.id,
			subscription_data: { metadata: { user_id: user.id, ...(early && { early_bird: '1' }) } },
			// The form is shown on our own page; Stripe sends people to return_url once it is done.
			ui_mode: 'embedded_page',
			return_url: `${url.origin}/join/done?session_id={CHECKOUT_SESSION_ID}`
		});
		return { plan: chosen, code, clientSecret: session.client_secret!, publishableKey: STRIPE_PUBLISHABLE_KEY! };
	}
};
