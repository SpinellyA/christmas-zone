import type { StoredActivityIdea } from './storedActivityIdea.ts';

/** A few ideas for the mock data. */
export const activityIdeaSeed: readonly StoredActivityIdea[] = [
	{
		id: 'idea-werewolf',
		title: 'Werewolf',
		kind: 'Game',
		details: 'One narrator, everyone else lies. Best with at least eight of us.',
		isAnonymous: false,
		authorSlug: 'bea',
		voterSlugs: ['bea', 'dex', 'tala']
	},
	{
		id: 'idea-tops',
		title: 'Midnight walk to Tops',
		kind: 'Event',
		details: '',
		isAnonymous: false,
		authorSlug: 'sky',
		voterSlugs: ['sky', 'pia']
	}
];
