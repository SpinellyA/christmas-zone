import { newId } from '#lib/shared/ids/newId.ts';
import type { StoredSongRequest } from './storedSongRequest.ts';

/** A few traditional carols so the queue isn't empty. Titles only. */
export function createSongRequestSeed(): StoredSongRequest[] {
	return [
		{
			id: newId(),
			title: 'Deck the Halls',
			artist: 'Traditional',
			isAnonymous: false,
			authorSlug: 'tala',
			voterSlugs: new Set(['tala', 'bea', 'sam', 'toni']),
			isPlayed: false
		},
		{
			id: newId(),
			title: 'Jingle Bells',
			artist: 'Traditional',
			isAnonymous: false,
			authorSlug: 'dex',
			voterSlugs: new Set(['dex', 'faye']),
			isPlayed: false
		},
		{
			id: newId(),
			title: 'Silent Night',
			artist: 'Traditional',
			isAnonymous: false,
			authorSlug: 'andi',
			voterSlugs: new Set(['andi']),
			isPlayed: true
		}
	];
}
