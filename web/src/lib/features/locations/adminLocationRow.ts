import type { ParticipantStatus } from '#lib/features/participants/participant.ts';
import type { PublicLocation } from './publicLocation.ts';

/**
 * One friend in Admin → Locations (`GET /api/admin/locations`): who they are, their exact pin (Host only), and what
 * the public site shows for them (`location`, blurred), or that they live at the TCZ House.
 */
export interface AdminLocationRow {
	readonly slug: string;
	readonly tag: string;
	readonly fullName: string;
	readonly photoUrl: string | null;
	readonly color: string;
	readonly status: ParticipantStatus;
	readonly livesAtHouse: boolean;
	/** The pin the Host dropped; null when not placed or at the House. Never shown outside Admin. */
	readonly exactLat: number | null;
	readonly exactLng: number | null;
	/** The blurred point and neighbourhood the public site shows; null when not placed or at the House. */
	readonly location: PublicLocation | null;
}

/** Where a row stands, for the list's words and the map. */
export type LocationStanding = 'placed' | 'house' | 'unplaced';

export function standingOf(row: AdminLocationRow): LocationStanding {
	if (row.livesAtHouse) {
		return 'house';
	}
	return row.exactLat !== null && row.exactLng !== null ? 'placed' : 'unplaced';
}

/** The list's line under a name: "Placed around Banilad", "At the TCZ House" or "Not placed". */
export function standingLine(row: AdminLocationRow): string {
	switch (standingOf(row)) {
		case 'house':
			return 'At the TCZ House';
		case 'placed':
			return row.location ? `Placed around ${row.location.area}` : 'Placed, saving…';
		default:
			return 'Not placed';
	}
}
