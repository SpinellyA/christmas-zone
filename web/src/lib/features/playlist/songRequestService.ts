import type { NewSongRequest, SongRequest } from './songRequest.ts';

/** The song queue. With the API, `viewerSlug` is always the signed-in friend, whatever is passed. */
export interface SongRequestService {
	/** Unplayed songs first, most votes first. */
	getQueue(viewerSlug: string): Promise<readonly SongRequest[]>;
	request(song: NewSongRequest, viewerSlug: string): Promise<void>;
	/** Adds the vote, or takes it back if this person already voted. */
	toggleVote(requestId: string, voterSlug: string): Promise<void>;
	markPlayed(requestId: string): Promise<void>;
	/** Called when the queue may have changed (with the API: someone else's request, heart or "played"). Returns a function that stops listening. */
	onQueueChanged(listener: () => void): () => void;
}
