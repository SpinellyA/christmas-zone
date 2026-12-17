/** A song request as you see it. Titles and artists only; no lyrics anywhere. */
export interface SongRequest {
	readonly id: string;
	readonly title: string;
	readonly artist: string;
	/** Null when they chose to stay anonymous (to everyone, the Host too). */
	readonly requestedBySlug: string | null;
	readonly hearts: number;
	/** Your heart is on it. */
	readonly isHearted: boolean;
	/** You asked for it. */
	readonly isMine: boolean;
	readonly isPlayed: boolean;
}

export interface NewSongRequest {
	readonly title: string;
	readonly artist: string;
	readonly isAnonymous: boolean;
}
