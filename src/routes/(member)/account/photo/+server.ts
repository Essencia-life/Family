import { error, json } from '@sveltejs/kit';
import { del, put } from '@vercel/blob';
import { BLOB_READ_WRITE_TOKEN } from '$app/env/private';
import { db, must } from '#lib/server/db.ts';
import { requireMember } from '#lib/server/guard.ts';
import type { RequestHandler } from './$types';

// The browser crops and shrinks the photo to a 512 px JPEG first (see PhotoUpload.svelte); this only accepts that result.
const MAX_BYTES = 300_000;
const isOurBlob = (url?: string | null) => !!url && new URL(url).hostname.endsWith('.public.blob.vercel-storage.com');

async function setImage(id: string, image: string | null) {
	const old = must(await db.schema('next_auth').from('users').select('image').eq('id', id).single()).image;
	must(await db.schema('next_auth').from('users').update({ image }).eq('id', id));
	// The old file is only garbage; failing to delete it must not fail the request.
	if (isOurBlob(old)) await del(old!, { token: BLOB_READ_WRITE_TOKEN }).catch(() => {});
}

export const POST: RequestHandler = async ({ request }) => {
	const member = await requireMember();
	if (!BLOB_READ_WRITE_TOKEN) error(503, 'Photo storage is not set up yet');
	const file = (await request.formData()).get('photo');
	if (!(file instanceof File) || file.size > MAX_BYTES) error(400, 'Please send the cropped photo');
	const head = new Uint8Array(await file.slice(0, 3).arrayBuffer());
	if (head[0] !== 0xff || head[1] !== 0xd8 || head[2] !== 0xff) error(400, 'The photo must be a JPEG');
	const blob = await put(`avatars/${member.id}.jpg`, file, {
		access: 'public',
		contentType: 'image/jpeg',
		addRandomSuffix: true, // a new URL per upload, so browsers never show the old photo from cache
		token: BLOB_READ_WRITE_TOKEN
	});
	await setImage(member.id, blob.url);
	return json({ url: blob.url });
};

export const DELETE: RequestHandler = async () => {
	const member = await requireMember();
	await setImage(member.id, null);
	return json({ url: null });
};
