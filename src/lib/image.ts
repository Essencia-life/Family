/** The photo formats we accept, told apart by their first bytes (never by what the browser claims). */
export const PHOTO_TYPES = { jpg: 'image/jpeg', webp: 'image/webp' } as const;

export function sniffPhoto(head: Uint8Array): keyof typeof PHOTO_TYPES | undefined {
	if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'jpg';
	const ascii = (from: number, to: number) => String.fromCharCode(...head.slice(from, to));
	if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp';
}
