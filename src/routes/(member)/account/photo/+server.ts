import { error, json } from '@sveltejs/kit';
import { isUpload } from '#lib/members.ts';
import { db, must } from '#lib/server/db.ts';
import { requireMember } from '#lib/server/guard.ts';
import type { RequestHandler } from './$types';

// The browser crops and shrinks the photo to a 512 px JPEG first (see PhotoUpload.svelte); this only accepts that result.
// It goes into the private `avatars` bucket (created in the profiles migration); users.image holds its key.
const MAX_BYTES = 300_000;
const avatars = () => db.storage.from('avatars');

async function setImage(id: string, image: string | null) {
	const old = must(await db.schema('next_auth').from('users').select('image').eq('id', id).single()).image;
	must(await db.schema('next_auth').from('users').update({ image }).eq('id', id));
	// The old file is only garbage; failing to delete it must not fail the request.
	if (isUpload(old)) await avatars().remove([old]).catch(() => {});
}

export const POST: RequestHandler = async ({ request }) => {
	const member = await requireMember();
	const file = (await request.formData()).get('photo');
	if (!(file instanceof File) || file.size > MAX_BYTES) error(400, 'Please send the cropped photo');
	const head = new Uint8Array(await file.slice(0, 3).arrayBuffer());
	if (head[0] !== 0xff || head[1] !== 0xd8 || head[2] !== 0xff) error(400, 'The photo must be a JPEG');
	const key = `${member.id}/${Date.now()}.jpg`; // a new key per upload, so browsers never show the old photo from cache
	const { error: failed } = await avatars().upload(key, file, { contentType: 'image/jpeg' });
	if (failed) throw failed;
	await setImage(member.id, key);
	return json({ ok: true });
};

export const DELETE: RequestHandler = async () => {
	const member = await requireMember();
	await setImage(member.id, null);
	return json({ ok: true });
};
