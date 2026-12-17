import type { NewSongRequest } from './songRequest.ts';

/** A song request as the mock data keeps it, with the names that pages never get to see. */
export interface StoredSongRequest extends NewSongRequest {
	readonly id: string;
	readonly authorSlug: string;
	readonly voterSlugs: ReadonlySet<string>;
	readonly isPlayed: boolean;
}
