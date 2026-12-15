import { redirect } from '@sveltejs/kit';
import { db, must } from '#lib/server/db.ts';
import { isMarkedForDeletion } from '#lib/server/deletion.ts';
import { hasAccess } from '#lib/server/guard.ts';
import type { PageServerLoad } from './$types';

// A new member's first visit to the home page goes to their profile once; after that the home page is home.
export const load: PageServerLoad = async ({ locals }) => {
	const user = (await locals.auth())?.user;
	const id = user?.id;
	if (!id) return;
	if (await isMarkedForDeletion(id)) redirect(303, '/restore');
	if (!(await hasAccess(id, user.email))) redirect(303, '/join');
	const profile = must(await db.from('profiles').select('onboarded_at').eq('user_id', id).maybeSingle());
	if (profile?.onboarded_at) return;
	must(await db.from('profiles').upsert({ user_id: id, onboarded_at: new Date().toISOString() }));
	redirect(303, '/account?welcome');
};
