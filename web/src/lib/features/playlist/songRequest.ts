/** A song request. Titles and artists only; no lyrics anywhere. */
export interface SongRequest {
	readonly id: string;
	readonly title: string;
	readonly artist: string;
	readonly requestedBySlug: string;
	readonly voterSlugs: ReadonlySet<string>;
	readonly isPlayed: boolean;
}

export function votesFor(request: SongRequest): number {
	return request.voterSlugs.size;
}
