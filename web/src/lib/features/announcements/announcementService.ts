import type { Announcement } from './announcement.ts';

export interface AnnouncementService {
	/** Pinned first, then newest first. */
	getFeed(): Promise<readonly Announcement[]>;
	post(announcement: Announcement): Promise<void>;
	/**
	 * Called when a new announcement arrives: posted here, or (with the API) live from the server.
	 * Each announcement is raised once. Returns a function that stops listening.
	 */
	onPosted(listener: (announcement: Announcement) => void): () => void;
}
