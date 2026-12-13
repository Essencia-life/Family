import { describe, expect, it } from 'vitest';
import { countryName, firstName } from './members.ts';

describe('members', () => {
	it('takes the first name', () => {
		expect(firstName('  Ana Maria Silva ')).toBe('Ana');
		expect(firstName('')).toBe('');
	});
	it('names countries from their code', () => {
		expect(countryName('PT')).toBe('Portugal');
		expect(countryName('')).toBe('');
	});
});
