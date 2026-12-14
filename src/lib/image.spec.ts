import { describe, expect, it } from 'vitest';
import { sniffPhoto } from './image.ts';

describe('sniffPhoto', () => {
	it('knows JPEG and WebP by their first bytes', () => {
		expect(sniffPhoto(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpg');
		expect(sniffPhoto(new TextEncoder().encode('RIFF\0\0\0\0WEBPVP8 '))).toBe('webp');
	});
	it('rejects everything else', () => {
		expect(sniffPhoto(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBeUndefined();
		expect(sniffPhoto(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBeUndefined();
	});
});
