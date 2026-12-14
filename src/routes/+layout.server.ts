import { avatarUrl } from '#lib/members.ts';
import { isMaintainer } from '#lib/server/guard.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, cookies }) => {
	const session = await locals.auth();
	const u = session?.user;
	return { session, avatar: u?.id ? avatarUrl(u.id, u.image) : null, maintainer: isMaintainer(session?.user?.email), tz: cookies.get('tz') };
};
