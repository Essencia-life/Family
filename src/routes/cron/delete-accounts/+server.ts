import { error, json } from '@sveltejs/kit';
import { CRON_SECRET } from '$app/env/private';
import { deleteDueAccounts } from '#lib/server/deletion.ts';
import type { RequestHandler } from './$types';

// Called daily by a Vercel Schedule (vercel.json), which sends `Authorization: Bearer $CRON_SECRET`.
export const GET: RequestHandler = async ({ request }) => {
	if (!CRON_SECRET) error(503, 'CRON_SECRET is not set');
	if (request.headers.get('authorization') !== `Bearer ${CRON_SECRET}`) error(401, 'Not allowed');
	return json({ deleted: await deleteDueAccounts() });
};
