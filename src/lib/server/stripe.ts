import Stripe from 'stripe';
import { error } from '@sveltejs/kit';
import { STRIPE_SECRET_KEY } from '$app/env/private';
import { db, must } from './db.ts';

let client: Stripe | undefined;
export function stripe() {
	if (!STRIPE_SECRET_KEY) error(503, 'Payments are not set up');
	return (client ??= new Stripe(STRIPE_SECRET_KEY));
}

/** Copies a subscription into public.memberships. Safe to run any number of times and in any order. */
export async function syncSubscription(id: string) {
	const sub = await stripe().subscriptions.retrieve(id, { expand: ['latest_invoice'] });
	const customer = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
	let userId = sub.metadata.user_id;
	if (!userId) {
		userId = must(await db.from('memberships').select('user_id').eq('stripe_customer_id', customer).maybeSingle())?.user_id ?? '';
	}
	if (!userId) return;

	const item = sub.items.data[0];
	const status = sub.status === 'active' || sub.status === 'trialing' ? 'active' : sub.status === 'past_due' ? 'past_due' : 'canceled';
	const row = {
		plan: item.price.recurring?.interval === 'year' ? 'yearly' : 'monthly',
		status,
		renews_on: new Date((sub.cancel_at ?? item.current_period_end) * 1000).toISOString().slice(0, 10),
		// What the member pays, discounts included (the latest invoice), so the account page shows the real price.
		amount_cents: typeof sub.latest_invoice === 'object' && sub.latest_invoice ? sub.latest_invoice.total : null,
		// Newer Stripe versions mark a cancellation with a date (cancel_at) instead of the flag.
		cancel_at_period_end: sub.cancel_at_period_end || sub.cancel_at != null,
		stripe_customer_id: customer,
		stripe_subscription_id: sub.id
	};
	if (status === 'canceled') {
		// An old subscription ending must not cancel the newer one that replaced it.
		must(await db.from('memberships').update(row).eq('user_id', userId).eq('stripe_subscription_id', sub.id));
	} else {
		must(await db.from('memberships').upsert({ user_id: userId, ...row, ...(sub.metadata.early_bird && { early_bird: true }) }));
	}
}
