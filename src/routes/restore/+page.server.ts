import { redirect } from '@sveltejs/kit';
import { cancelDeletion, isMarkedForDeletion } from '#lib/server/deletion.ts';
import { signOut } from '../../auth.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const id = (await locals.auth())?.user?.id;
	if (!id) redirect(303, '/login');
	if (!(await isMarkedForDeletion(id))) redirect(303, '/home');
};

export const actions: Actions = {
	restore: async ({ locals }) => {
		const id = (await locals.auth())?.user?.id;
		if (!id) redirect(303, '/login');
		await cancelDeletion(id);
		redirect(303, '/home');
	},
	// The account stays marked and is deleted when the grace period ends.
	logout: signOut
};
