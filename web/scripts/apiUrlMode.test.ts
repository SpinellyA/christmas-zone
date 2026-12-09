import { describe, expect, it } from 'vitest';
import { apiUrlMode } from './apiUrlMode.ts';

describe('what VITE_API_URL means', () => {
	it('is the demo data when empty or unset', () => {
		expect(apiUrlMode(undefined)).toBe('mock');
		expect(apiUrlMode(null)).toBe('mock');
		expect(apiUrlMode('   ')).toBe('mock');
	});

	it('is the same origin for exactly "/"', () => {
		expect(apiUrlMode('/')).toBe('same-origin');
		expect(apiUrlMode(' / ')).toBe('same-origin');
	});

	it('is an API somewhere else for a full address', () => {
		expect(apiUrlMode('http://localhost:5300')).toBe('remote');
		expect(apiUrlMode('https://tcz.onrender.com/')).toBe('remote');
	});
});
