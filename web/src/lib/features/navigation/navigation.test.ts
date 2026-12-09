import { describe, expect, it } from 'vitest';
import { isActiveNavItem, moreSectionsFor, navItems, navItemsVisibleTo } from './navItems.ts';
import { isPublicRoute } from './publicRoutes.ts';

describe('isPublicRoute', () => {
	it.each([
		'',
		'/',
		'#the-crew',
		'participants',
		'participants/',
		'participants/sky',
		'participants/sky?from=share'
	])('the landing page and the crew are public ("%s")', (path) => {
		expect(isPublicRoute(path)).toBe(true);
	});

	it.each([
		'secret-santa',
		'admin',
		'program',
		'program/wrap-battle',
		'leaderboard',
		'location',
		'participants/sky/wishlist'
	])('private pages need a sign-in ("%s")', (path) => {
		expect(isPublicRoute(path)).toBe(false);
	});
});

describe('navItems', () => {
	const host = true;
	const guest = false;

	it('only the Host sees Admin', () => {
		expect(navItemsVisibleTo(host).some((item) => item.href === '/admin')).toBe(true);
		expect(navItemsVisibleTo(guest).some((item) => item.href === '/admin')).toBe(false);
			});

	it('the phone has four main tabs and the rest is grouped under More', () => {
		expect(navItems.filter((item) => item.inTabBar)).toHaveLength(4);
		expect(moreSectionsFor(guest).map((group) => group.title)).toEqual([
			'The night',
			'Getting there',
			'Extras'
		]);
		expect(moreSectionsFor(host).at(-1)!.title).toBe('Host');
	});

	it('a page under a menu item keeps that item active, and Home only matches itself', () => {
		const program = navItems.find((item) => item.href === '/program')!;
		const home = navItems.find((item) => item.href === '/')!;

		expect(isActiveNavItem(program, '/program/wrap-battle')).toBe(true);
		expect(isActiveNavItem(program, '/programme')).toBe(false);
		expect(isActiveNavItem(home, '/')).toBe(true);
		expect(isActiveNavItem(home, '/program')).toBe(false);
	});
});
