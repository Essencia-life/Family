import { fail, redirect } from '@sveltejs/kit';
import { db, must } from '#lib/server/db.ts';
import { hasActiveSubscription, requestDeletion } from '#lib/server/deletion.ts';
import { stripe } from '#lib/server/stripe.ts';
import { signOut } from '../../../auth.ts';
import type { Actions } from './$types';

export const actions: Actions = {
	// One click logs out: a POST to this action skips Auth.js's confirmation page.
	logout: signOut,
	// Marks the account for deletion; a daily job removes it after the grace period (see deletion.ts). Logging in again cancels it.
	delete: async ({ locals }) => {
		const id = (await locals.auth())?.user?.id;
		if (!id) redirect(303, '/login?callbackUrl=/account');
		try {
			if (await hasActiveSubscription(id)) {
				return fail(400, { deleteError: 'You still have an active membership. Please cancel it first with "Manage membership"; once it has ended you can delete your account.' });
			}
			await requestDeletion(id);
		} catch (e) {
			console.error('Account deletion failed', e);
			return fail(500, { deleteError: 'Your account could not be marked for deletion. Please try again.' });
		}
		redirect(303, '/login?deleted');
	},
	// Stripe's own page to cancel, switch plan or change the card.
	portal: async ({ locals, url }) => {
		const id = (await locals.auth())?.user?.id;
		if (!id) redirect(303, '/login?callbackUrl=/account');
		let target;
		try {
			const m = must(await db.from('memberships').select('stripe_customer_id').eq('user_id', id).maybeSingle());
			if (m?.stripe_customer_id) {
				target = (await stripe().billingPortal.sessions.create({ customer: m.stripe_customer_id, return_url: `${url.origin}/account` })).url;
			}
		} catch (e) {
			console.error('Customer portal failed', e);
			const message = e instanceof Error ? e.message : (e as { message?: string })?.message;
			return fail(400, { portalError: message || 'The portal could not be opened' });
		}
		// SvelteKit 3 only follows an external redirect that is allowlisted.
		redirect(303, target ?? '/account', { external: ['https://billing.stripe.com'] });
	}
};
