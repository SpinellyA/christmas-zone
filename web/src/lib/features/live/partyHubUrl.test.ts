import { describe, expect, it } from 'vitest';
import { partyHubUrl } from './partyHubUrl.ts';

describe("the live-update hub's address", () => {
	it('follows an API somewhere else, with or without a trailing slash', () => {
		expect(partyHubUrl('http://localhost:5300')).toBe('http://localhost:5300/hubs/party');
		expect(partyHubUrl('http://localhost:5300/')).toBe('http://localhost:5300/hubs/party');
	});

	it('is relative to the page when the API is the same origin', () => {
		expect(partyHubUrl('/')).toBe('/hubs/party');
	});
});
