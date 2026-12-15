import { db } from '#lib/server/db.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const { count, error } = await db.from('memberships').select('*', { count: 'exact', head: true }).eq('early_bird', true);
	if (error) throw error;
	return { earlyBirdSeats: count ?? 0 };
};
