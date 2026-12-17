import type { NavItem, NavSection } from './navItem.ts';

function page(
	title: string,
	shortTitle: string,
	href: string,
	icon: NavItem['icon'],
	section: NavSection,
	options: { inTabBar?: boolean; hostOnly?: boolean } = {}
): NavItem {
	return {
		title,
		shortTitle,
		href,
		icon,
		section,
		inTabBar: options.inTabBar ?? false,
		hostOnly: options.hostOnly ?? false
	};
}

/** Every page in the menus, in one place. The top bar, tab bar and "More" sheet all read from here. */
export const navItems: readonly NavItem[] = [
	page('Home', 'Home', '/', 'house', 'TheNight', { inTabBar: true }),
	page('Program', 'Program', '/program', 'calendar', 'TheNight', { inTabBar: true }),
	page('Secret Santa', 'Santa', '/secret-santa', 'gift', 'TheNight', { inTabBar: true }),
	page('Leaderboard', 'Scores', '/leaderboard', 'trophy', 'TheNight', { inTabBar: true }),
	page('Announcements', 'News', '/announcements', 'megaphone', 'TheNight'),
	page('Participants', 'People', '/participants', 'users', 'TheNight'),
	page('Location', 'Location', '/location', 'map-pin', 'GettingThere'),
	page('Info & FAQ', 'Info', '/info', 'help', 'GettingThere'),
	page('Activity ideas', 'Ideas', '/ideas', 'sparkles', 'Extras'),
	page('Potluck', 'Potluck', '/potluck', 'utensils', 'Extras'),
	page('The Tab', 'Tab', '/tab', 'receipt', 'Extras'),
	page('Song requests', 'Songs', '/playlist', 'music', 'Extras'),
	page('Awards', 'Awards', '/awards', 'award', 'Extras'),
	page('Gallery', 'Gallery', '/gallery', 'images', 'Extras'),
	page('Party Mode (TV)', 'TV', '/party', 'tv', 'Extras'),
	page('Admin', 'Admin', '/admin', 'shield-check', 'Host', { hostOnly: true })
];

/** Admin only shows for the Host. */
export function navItemsVisibleTo(isHost: boolean): NavItem[] {
	return navItems.filter((item) => !item.hostOnly || isHost);
}

/** Everything that isn't one of the four phone tabs, grouped by section in menu order. */
export function moreSectionsFor(
	isHost: boolean
): { section: NavSection; title: string; items: NavItem[] }[] {
	const groups: { section: NavSection; title: string; items: NavItem[] }[] = [];
	for (const item of navItemsVisibleTo(isHost).filter((candidate) => !candidate.inTabBar)) {
		let group = groups.find((existing) => existing.section === item.section);
		if (!group) {
			group = { section: item.section, title: navSectionTitle(item.section), items: [] };
			groups.push(group);
		}
		group.items.push(item);
	}
	return groups;
}

export function navSectionTitle(section: NavSection): string {
	switch (section) {
		case 'TheNight':
			return 'The night';
		case 'GettingThere':
			return 'Getting there';
		case 'Extras':
			return 'Extras';
		case 'Host':
			return 'Host';
	}
}

/** True when `pathname` is this item's page or one below it ("/program/wrap-battle" is under Program). */
export function isActiveNavItem(item: NavItem, pathname: string): boolean {
	if (item.href === '/') {
		return pathname === '/';
	}
	return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
