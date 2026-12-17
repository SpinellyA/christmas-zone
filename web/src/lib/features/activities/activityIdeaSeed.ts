import type { ActivityIdea } from './activityIdea.ts';

/** A few ideas for the mock data. */
export const activityIdeaSeed: readonly ActivityIdea[] = [
	{
		id: 'idea-werewolf',
		title: 'Werewolf',
		kind: 'Game',
		details: 'One narrator, everyone else lies. Best with at least eight of us.',
		suggestedBySlug: 'bea',
		voterSlugs: ['bea', 'dex', 'tala']
	},
	{
		id: 'idea-tops',
		title: 'Midnight walk to Tops',
		kind: 'Event',
		details: '',
		suggestedBySlug: 'sky',
		voterSlugs: ['sky', 'pia']
	}
];
