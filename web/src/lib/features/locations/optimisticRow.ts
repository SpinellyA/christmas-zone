import type { AdminLocationRow } from './adminLocationRow.ts';
import type { LocationChange } from './locationChange.ts';

/**
 * How a row looks the moment the Host acts, before the server answers. The blurred point is the server's to work
 * out, so a new pin has no public point until the answer comes back ("saving…").
 */
export function optimisticRow(row: AdminLocationRow, change: LocationChange): AdminLocationRow {
	switch (change.kind) {
		case 'pin':
			return { ...row, livesAtHouse: false, exactLat: change.lat, exactLng: change.lng, location: null };
		case 'house':
			return { ...row, livesAtHouse: true, exactLat: null, exactLng: null, location: null };
		case 'clear':
			return { ...row, livesAtHouse: false, exactLat: null, exactLng: null, location: null };
	}
}

/** What the page says once a change is saved, in the site's voice. */
export function savedMessage(row: AdminLocationRow, change: LocationChange): string {
	switch (change.kind) {
		case 'pin':
			return row.location
				? `${row.tag} is pinned. Visitors see: around ${row.location.area}.`
				: `${row.tag} is pinned.`;
		case 'house':
			return `${row.tag} lives at the TCZ House now. The House is their light.`;
		case 'clear':
			return `${row.tag} is off the map, back on an automatic spot in the city.`;
	}
}
