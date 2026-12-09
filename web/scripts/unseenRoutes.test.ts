import { describe, expect, it } from 'vitest';
import { failOnUnexpectedUnseenRoutes } from './unseenRoutes.ts';

describe('prerendered routes the build never reached', () => {
	it('allows no player cards (an empty guest list)', () => {
		expect(() =>
			failOnUnexpectedUnseenRoutes({ routes: ['/(public)/participants/[slug]'], message: 'unseen' })
		).not.toThrow();
	});

	it('still fails the build for any other route', () => {
		expect(() =>
			failOnUnexpectedUnseenRoutes({
				routes: ['/(public)/participants/[slug]', '/(public)/participants'],
				message: 'unseen: /(public)/participants'
			})
		).toThrow('unseen: /(public)/participants');
	});
});
