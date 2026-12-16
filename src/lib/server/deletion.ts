import { GRACE_DAYS } from '#lib/deletion.ts';
import { PAYMENTS } from './guard.ts';
import { db, must } from './db.ts';
import { avatars } from './photo.ts';
import { stripe } from './stripe.ts';


/** Marks the account for deletion and ends its sessions, so the member is out at once. */
export async function requestDeletion(id: string) {
	must(await db.from('profiles').upsert({ user_id: id, deletion_requested_at: new Date().toISOString() }));
	must(await db.schema('next_auth').from('sessions').delete().eq('userId', id));
}

/** When the account will be deleted, or null if it is not marked. */
export async function deletionDate(id: string) {
	const at = must(await db.from('profiles').select('deletion_requested_at').eq('user_id', id).maybeSingle())?.deletion_requested_at;
	return at ? new Date(new Date(at).getTime() + GRACE_DAYS * 864e5) : null;
}

/** True while the account waits for deletion. */
export async function isMarkedForDeletion(id: string) {
	return !!(await deletionDate(id));
}

/** Takes the request back (the member confirms on /restore). */
export async function cancelDeletion(id: string) {
	must(await db.from('profiles').update({ deletion_requested_at: null }).eq('user_id', id).not('deletion_requested_at', 'is', null));
}

/** True while a subscription has not ended (cancelled but running to the end of the period counts too). */
export async function hasActiveSubscription(id: string) {
	if (!PAYMENTS) return false;
	const m = must(await db.from('memberships').select('status, stripe_subscription_id').eq('user_id', id).maybeSingle());
	if (!m) return false;
	// Ask Stripe, so a cancellation the webhook missed does not block the member.
	if (m.stripe_subscription_id) {
		const sub = await stripe().subscriptions.retrieve(m.stripe_subscription_id);
		return !['canceled', 'incomplete_expired'].includes(sub.status);
	}
	return m.status !== 'canceled';
}

/**
 * Deletes the user. Foreign keys cascade to profile, membership, posts, replies, progress, sessions and logins.
 * The Stripe customer stays in Stripe (invoices must be kept for tax).
 */
export async function deleteAccount(id: string) {
	const files = must(await avatars().list(id));
	if (files.length) must(await avatars().remove(files.map((f) => `${id}/${f.name}`)));
	must(await db.schema('next_auth').from('users').delete().eq('id', id));
}

/** The daily job: deletes everyone whose grace period is over (unless a subscription is somehow still running). */
export async function deleteDueAccounts() {
	const cutoff = new Date(Date.now() - GRACE_DAYS * 864e5).toISOString();
	const due = must(await db.from('profiles').select('user_id').lt('deletion_requested_at', cutoff));
	let deleted = 0;
	for (const { user_id } of due) {
		try {
			if (await hasActiveSubscription(user_id)) continue;
			await deleteAccount(user_id);
			deleted++;
		} catch (e) {
			console.error('Deleting account failed', user_id, e);
		}
	}
	return deleted;
}
