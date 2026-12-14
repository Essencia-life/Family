import { redirect } from '@sveltejs/kit';
import { db, must } from '#lib/server/db.ts';
import type { PageServerLoad } from './$types';

// A new member's first visit to the home page goes to their profile once; after that the home page is home.
export const load: PageServerLoad = async ({ locals }) => {
	const id = (await locals.auth())?.user?.id;
	if (!id) return;
	const profile = must(await db.from('profiles').select('onboarded_at').eq('user_id', id).maybeSingle());
	if (profile?.onboarded_at) return;
	must(await db.from('profiles').upsert({ user_id: id, onboarded_at: new Date().toISOString() }));
	redirect(303, '/account?welcome');
};
