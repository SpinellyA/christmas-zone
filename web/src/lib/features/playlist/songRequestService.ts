import type { SongRequest } from './songRequest.ts';

export interface SongRequestService {
	/** Unplayed songs first, most votes first. */
	getQueue(): Promise<readonly SongRequest[]>;
	request(title: string, artist: string, requestedBySlug: string): Promise<void>;
	/** Adds the vote, or takes it back if this person already voted. */
	toggleVote(requestId: string, voterSlug: string): Promise<void>;
	markPlayed(requestId: string): Promise<void>;
	/** Called when the queue may have changed (with the API: someone else's request, heart or "played"). Returns a function that stops listening. */
	onQueueChanged(listener: () => void): () => void;
}
