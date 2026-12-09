import { describe, expect, it } from 'vitest';
import { ApiClient } from './apiClient.ts';
import { fakeFetch } from './fakeFetch.ts';
import { instantFromIso } from './instantFromIso.ts';

describe('ApiClient', () => {
	it('joins the base address and path, ignoring a trailing slash', async () => {
		const fetch = fakeFetch({ '/api/venue': { name: 'The TCZ House' } });
		const api = new ApiClient('http://localhost:5300/', fetch);

		const venue = await api.getJson<{ name: string }>('/api/venue');

		expect(venue.name).toBe('The TCZ House');
		expect(fetch.requestedUrls).toEqual(['http://localhost:5300/api/venue']);
	});

	it('calls relative addresses when the API is the same origin ("/")', async () => {
		const fetch = fakeFetch({ '/api/venue': { name: 'The TCZ House' } });
		const api = new ApiClient('/', fetch);

		const venue = await api.getJson<{ name: string }>('/api/venue');

		expect(venue.name).toBe('The TCZ House');
		expect(fetch.requestedUrls).toEqual(['/api/venue']);
		expect(api.urlFor('/api/participants/mika/photo?v=1')).toBe('/api/participants/mika/photo?v=1');
	});

	it('throws when the API answers with an error', async () => {
		const api = new ApiClient('http://localhost:5300', fakeFetch({}));

		await expect(api.getJson('/api/party')).rejects.toThrow('GET /api/party failed with 404');
	});

	it('getJsonOrNull turns a 404 into null', async () => {
		const api = new ApiClient('http://localhost:5300', fakeFetch({}));

		expect(await api.getJsonOrNull('/api/participants/nobody')).toBeNull();
	});
});

describe('instantFromIso', () => {
	it('reads UTC text from the API as milliseconds', () => {
		expect(instantFromIso('2026-12-26T11:00:00+00:00')).toBe(Date.UTC(2026, 11, 26, 11, 0));
	});

	it('refuses text that is not a date', () => {
		expect(() => instantFromIso('soon')).toThrow('Not a valid date');
	});
});
