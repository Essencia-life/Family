import { error } from '@sveltejs/kit';
import { STRIPE_WEBHOOK_SECRET } from '$app/env/private';
import { stripe, syncSubscription } from '#lib/server/stripe.ts';
import type { RequestHandler } from './$types';

// Stripe calls this on every subscription change. The signature proves it is really Stripe.
export const POST: RequestHandler = async ({ request }) => {
	if (!STRIPE_WEBHOOK_SECRET) error(503, 'Webhook secret is not set');
	const signature = request.headers.get('stripe-signature') ?? '';
	let event;
	try {
		event = await stripe().webhooks.constructEventAsync(await request.text(), signature, STRIPE_WEBHOOK_SECRET);
	} catch {
		error(400, 'Invalid signature');
	}
	if (event.type.startsWith('customer.subscription.')) await syncSubscription((event.data.object as { id: string }).id);
	return new Response('ok');
};
