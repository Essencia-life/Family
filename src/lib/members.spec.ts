import { describe, expect, it } from 'vitest';
import { avatarUrl, countryName, firstName } from './members.ts';

describe('members', () => {
	it('takes the first name', () => {
		expect(firstName('  Ana Maria Silva ')).toBe('Ana');
		expect(firstName('')).toBe('');
	});
	it('names countries from their code', () => {
		expect(countryName('PT')).toBe('Portugal');
		expect(countryName('')).toBe('');
	});
	it('serves uploaded photos through /avatar and never shows other photos', () => {
		expect(avatarUrl('u1', 'https://abc.private.blob.vercel-storage.com/avatars/u1-x.jpg')).toBe('/avatar/u1?v=avatars%2Fu1-x.jpg');
		expect(avatarUrl('u1', 'https://lh3.googleusercontent.com/a/photo')).toBeNull();
		expect(avatarUrl('u1', null)).toBeNull();
	});
});
