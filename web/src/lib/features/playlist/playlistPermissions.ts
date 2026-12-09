import type { SongRequest } from './songRequest.ts';

/** Only the Host marks songs as played (there's no DJ role any more). */
export function canMarkPlayed(isHost: boolean): boolean {
	return isHost;
}

export function hasVoted(request: SongRequest, viewerSlug: string | null): boolean {
	return viewerSlug !== null && request.voterSlugs.has(viewerSlug);
}

/** A request needs both a title and an artist. */
export function canRequest(title: string, artist: string): boolean {
	return title.trim().length > 0 && artist.trim().length > 0;
}
