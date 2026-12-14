import { error } from '@sveltejs/kit';
import { get } from '@vercel/blob';
import * as v from 'valibot';
import { BLOB_READ_WRITE_TOKEN } from '$app/env/private';
import { db, must } from '#lib/server/db.ts';
import { requireMember } from '#lib/server/guard.ts';
import { isBlobUrl } from '#lib/members.ts';
import type { RequestHandler } from './$types';

// Photos sit in a private Blob store, so only signed-in members get them, through this route.
export const GET: RequestHandler = async ({ params, request }) => {
	await requireMember();
	if (!v.is(v.pipe(v.string(), v.uuid()), params.id)) error(404, 'No photo');
	const image = must(await db.schema('next_auth').from('users').select('image').eq('id', params.id).maybeSingle())?.image;
	if (!isBlobUrl(image)) error(404, 'No photo');
	const blob = await get(image!, {
		access: 'private',
		token: BLOB_READ_WRITE_TOKEN,
		ifNoneMatch: request.headers.get('if-none-match') ?? undefined
	});
	if (!blob) error(404, 'No photo');
	// `private`: never in a shared cache. `no-cache`: the browser asks again, and gets a cheap 304 while the photo is unchanged.
	const headers = { ETag: blob.blob.etag, 'Cache-Control': 'private, no-cache', 'X-Content-Type-Options': 'nosniff' };
	if (blob.statusCode === 304) return new Response(null, { status: 304, headers });
	return new Response(blob.stream, { headers: { ...headers, 'Content-Type': blob.blob.contentType } });
};
