import { requireUser } from '#lib/server/guard.ts';
import { db, must } from '#lib/server/db.ts';
import type { RequestHandler } from './$types';

// "Download my data" (GDPR Art. 15 and 20): everything we hold about the signed-in person, as JSON.
export const GET: RequestHandler = async () => {
	const { id } = await requireUser();
	const own = (table: string, column = 'user_id') => db.from(table).select('*').eq(column, id).then(must);
	const [user, logins, profile, membership, threads, replies, circles, practised, lessons, seen] = await Promise.all([
		db.schema('next_auth').from('users').select('*').eq('id', id).single().then(must),
		// No tokens: only which login methods are connected.
		db.schema('next_auth').from('accounts').select('provider, type, providerAccountId').eq('userId', id).then(must),
		own('profiles'),
		own('memberships'),
		own('threads', 'author_id'),
		own('replies', 'author_id'),
		own('circle_rsvps'),
		own('practised'),
		own('lesson_progress'),
		own('notifications_seen')
	]);
	const body = { exported_at: new Date().toISOString(), user, logins, profile, membership, threads, replies, new_moon_rsvps: circles, practised, lesson_progress: lessons, notifications_seen: seen };
	return new Response(JSON.stringify(body, null, 2), {
		headers: { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="essencia-family-my-data.json"', 'Cache-Control': 'no-store' }
	});
};
