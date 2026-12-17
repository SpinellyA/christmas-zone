import type { NewActivityIdea } from './activityIdea.ts';

/** An idea as the mock data keeps it, with the names that pages never get to see. */
export interface StoredActivityIdea extends NewActivityIdea {
	readonly id: string;
	readonly authorSlug: string;
	readonly voterSlugs: readonly string[];
}
