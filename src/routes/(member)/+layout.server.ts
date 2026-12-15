import { redirect } from '@sveltejs/kit';
import { hasAccess } from '#lib/server/guard.ts';
import type { LayoutServerLoad } from './$types';

// Page-level redirect for people who are not signed in or have no membership. The data itself is protected in each remote function.
export const load: LayoutServerLoad = async ({ parent, url }) => {
	const { session } = await parent();
	if (!session?.user) redirect(303, `/login?callbackUrl=${encodeURIComponent(url.pathname)}`);
	// The account page stays open, so people can see and manage their billing.
	if (!url.pathname.startsWith('/account') && !(await hasAccess(session.user.id!, session.user.email))) redirect(303, '/join');
};
