import { error } from '@sveltejs/kit';
import { command, form, query } from '$app/server';
import * as v from 'valibot';
import { PHOTO_TYPES, sniffPhoto } from '#lib/image.ts';
import { COUNTRIES, INTERESTS, VISITS, avatarUrl } from '#lib/members.ts';
import { db, must } from '#lib/server/db.ts';
import { avatars, setPhoto } from '#lib/server/photo.ts';
import { PAYMENTS, requireUser } from '#lib/server/guard.ts';
import { syncSubscription } from '#lib/server/stripe.ts';

export const getAccount = query(async () => {
	const member = await requireUser();
	// Stripe is the source of truth: refresh first, so cancellations show even when the webhook missed them.
	const known = must(await db.from('memberships').select('stripe_subscription_id').eq('user_id', member.id).maybeSingle());
	if (known?.stripe_subscription_id) await syncSubscription(known.stripe_subscription_id).catch((e) => console.error('Membership refresh failed', e));
	const row = must(
		await db.from('memberships').select('plan, status, renews_on, amount_cents, cancel_at_period_end, stripe_customer_id').eq('user_id', member.id).maybeSingle()
	);
	// The customer id stays on the server; the page only learns whether there is a billing portal to open.
	const membership = row && { plan: row.plan, status: row.status, renews_on: row.renews_on, ending: row.cancel_at_period_end, amount: row.amount_cents == null ? null : row.amount_cents / 100, billing: !!row.stripe_customer_id };
	const [user, profile] = await Promise.all([
		db.schema('next_auth').from('users').select('image').eq('id', member.id).single(),
		db.from('profiles').select('country, visited, interests, show_in_overview, show_practices, show_moon').eq('user_id', member.id).maybeSingle()
	]);
	return { ...member, payments: PAYMENTS, image: avatarUrl(member.id, must(user).image), membership, profile: must(profile) };
});

export const updateName = form(
	v.object({ name: v.pipe(v.string(), v.trim(), v.nonEmpty('Please enter your name'), v.maxLength(100)) }),
	async ({ name }) => {
		const member = await requireUser();
		must(await db.schema('next_auth').from('users').update({ name }).eq('id', member.id));
		await getAccount().refresh();
		return { saved: true };
	}
);

export const updateProfile = form(
	v.object({
		// Not called `country`: browsers recognise that name and autofill their saved address into it.
		lives_in: v.picklist(['', ...COUNTRIES]),
		visited: v.picklist(['', ...Object.keys(VISITS)]),
		interests: v.optional(v.array(v.picklist(INTERESTS)), [])
	}),
	async ({ lives_in, visited, interests }) => {
		const member = await requireUser();
		must(await db.from('profiles').upsert({ user_id: member.id, country: lives_in || null, visited: visited || null, interests }));
		await getAccount().refresh();
		return { saved: true };
	}
);

export const updatePrivacy = form(
	v.object({
		show_in_overview: v.optional(v.boolean(), false),
		show_practices: v.optional(v.boolean(), false),
		show_moon: v.optional(v.boolean(), false)
	}),
	async (flags) => {
		const member = await requireUser();
		must(await db.from('profiles').upsert({ user_id: member.id, ...flags }));
		await getAccount().refresh();
		return { saved: true };
	}
);

// The browser crops and shrinks the photo to a 512 px WebP (or JPEG) first (see PhotoUpload.svelte); this only accepts that result.
export const uploadPhoto = form(
	v.object({ photo: v.pipe(v.file('Please choose a photo'), v.maxSize(300_000, 'The photo is too big')) }),
	async ({ photo }) => {
		const member = await requireUser();
		const type = sniffPhoto(new Uint8Array(await photo.slice(0, 12).arrayBuffer()));
		if (!type) error(400, 'The photo must be a WebP or JPEG');
		const key = `${member.id}/${Date.now()}.${type}`; // a new key per upload, so browsers never show the old photo from cache
		const { error: failed } = await avatars().upload(key, photo, { contentType: PHOTO_TYPES[type] });
		if (failed) throw failed;
		await setPhoto(member.id, key);
		await getAccount().refresh();
		return { saved: true };
	}
);

export const removePhoto = command(async () => {
	const member = await requireUser();
	await setPhoto(member.id, null);
	await getAccount().refresh();
});
