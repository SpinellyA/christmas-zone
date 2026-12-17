import type { ActivityIdea, NewActivityIdea } from './activityIdea.ts';

/** The pool of activity ideas. With the API, `viewerSlug` is always the signed-in friend, whatever is passed. */
export interface ActivityIdeaService {
	/** Most hearts first, then whichever was suggested first. */
	getPool(viewerSlug: string): Promise<readonly ActivityIdea[]>;
	/** Adds an idea, with the author's own heart on it. */
	suggest(idea: NewActivityIdea, viewerSlug: string): Promise<void>;
	setHeart(ideaId: string, isHearted: boolean, viewerSlug: string): Promise<void>;
	/** For whoever suggested it, or the Host. */
	remove(ideaId: string): Promise<void>;
	/** Called after every change (with the API: other friends' too). Returns a function that stops listening. */
	onPoolChanged(listener: () => void): () => void;
}
