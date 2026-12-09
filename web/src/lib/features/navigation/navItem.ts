import type { IconName } from '#lib/components/icons/iconRegistry.ts';

export type NavSection = 'TheNight' | 'GettingThere' | 'Extras' | 'Host';

export interface NavItem {
	readonly title: string;
	/** Used in the bottom tab bar where space is tight. */
	readonly shortTitle: string;
	/** "/" for Home. */
	readonly href: string;
	readonly icon: IconName;
	readonly section: NavSection;
	/** True for the four main phone tabs (the fifth is "More"). */
	readonly inTabBar: boolean;
	readonly hostOnly: boolean;
}
