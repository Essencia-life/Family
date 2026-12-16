import { redirect } from '@sveltejs/kit';
import { cancelDeletion, deletionDate } from '#lib/server/deletion.ts';
import { signOut } from '../../auth.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const id = (await locals.auth())?.user?.id;
	if (!id) redirect(303, '/login');
	const date = await deletionDate(id);
	if (!date) redirect(303, '/home');
	return { daysLeft: Math.max(0, Math.ceil((date.getTime() - Date.now()) / 864e5)) };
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
