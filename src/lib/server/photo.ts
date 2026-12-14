import { isUpload } from '#lib/members.ts';
import { db, must } from './db.ts';

/** The private bucket for member photos (created in the profiles migration). */
export const avatars = () => db.storage.from('avatars');

/** Sets (or, with null, removes) a member's photo: `key` is the file in the bucket, kept in users.image. */
export async function setPhoto(id: string, key: string | null) {
	const old = must(await db.schema('next_auth').from('users').select('image').eq('id', id).single()).image;
	must(await db.schema('next_auth').from('users').update({ image: key }).eq('id', id));
	// The old file is only garbage; failing to delete it must not fail the request.
	if (isUpload(old)) await avatars().remove([old]).catch(() => {});
}
