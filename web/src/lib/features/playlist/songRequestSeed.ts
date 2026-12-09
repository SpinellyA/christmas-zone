import { newId } from '#lib/shared/ids/newId.ts';
import type { SongRequest } from './songRequest.ts';

/** A few traditional carols so the queue isn't empty. Titles only. */
export function createSongRequestSeed(): SongRequest[] {
	return [
		{
			id: newId(),
			title: 'Deck the Halls',
			artist: 'Traditional',
			requestedBySlug: 'tala',
			voterSlugs: new Set(['tala', 'bea', 'sam', 'toni']),
			isPlayed: false
		},
		{
			id: newId(),
			title: 'Jingle Bells',
			artist: 'Traditional',
			requestedBySlug: 'dex',
			voterSlugs: new Set(['dex', 'faye']),
			isPlayed: false
		},
		{
			id: newId(),
			title: 'Silent Night',
			artist: 'Traditional',
			requestedBySlug: 'andi',
			voterSlugs: new Set(['andi']),
			isPlayed: true
		}
	];
}
