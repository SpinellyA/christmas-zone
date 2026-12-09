import { describe, expect, it } from 'vitest';
import { isPartyModeRoute } from './partyModeRoute.ts';

describe('isPartyModeRoute', () => {
	it('is true only for the TV view', () => {
		expect(isPartyModeRoute('/(bare)/party')).toBe(true);
	});

	it('is false for every other page, including the not-found page', () => {
		expect(isPartyModeRoute('/(public)')).toBe(false);
		expect(isPartyModeRoute('/(app)/announcements')).toBe(false);
		expect(isPartyModeRoute('/(bare)/join')).toBe(false);
		expect(isPartyModeRoute(null)).toBe(false);
	});
});
