import { error } from '@sveltejs/kit';
import * as v from 'valibot';
import { PHOTO_TYPES } from '#lib/image.ts';
import { isUpload } from '#lib/members.ts';
import { db, must } from '#lib/server/db.ts';
import { requireMember } from '#lib/server/guard.ts';
import type { RequestHandler } from './$types';

// Photos sit in a private bucket, so only signed-in members get them, through this route.
export const GET: RequestHandler = async ({ params }) => {
	await requireMember();
	if (!v.is(v.pipe(v.string(), v.uuid()), params.id)) error(404, 'No photo');
	const image = must(await db.schema('next_auth').from('users').select('image').eq('id', params.id).maybeSingle())?.image;
	if (!isUpload(image)) error(404, 'No photo');
	const { data, error: failed } = await db.storage.from('avatars').download(image);
	if (failed || !data) error(404, 'No photo');
	// The URL carries the key (`?v=`), which is new for every upload, so a day in the browser's own cache is safe. `private`: never in a shared cache.
	return new Response(data.stream(), {
		headers: { 'Content-Type': PHOTO_TYPES[image.endsWith('.webp') ? 'webp' : 'jpg'], 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' }
	});
};
