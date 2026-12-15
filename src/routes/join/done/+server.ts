import { error, redirect } from '@sveltejs/kit';
import { stripe, syncSubscription } from '#lib/server/stripe.ts';
import type { RequestHandler } from './$types';

// Stripe sends people back here after checkout. We sync right away instead of waiting for the webhook, so they land inside.
export const GET: RequestHandler = async ({ locals, url }) => {
	const user = (await locals.auth())?.user;
	if (!user?.id) redirect(303, '/login?callbackUrl=/');
	const sessionId = url.searchParams.get('session_id');
	if (!sessionId) redirect(303, '/join');
	const session = await stripe().checkout.sessions.retrieve(sessionId);
	if (session.client_reference_id !== user.id) error(403, 'This checkout belongs to someone else');
	const sub = session.subscription;
	if (sub) await syncSubscription(typeof sub === 'string' ? sub : sub.id);
	redirect(303, '/account?welcome');
};
