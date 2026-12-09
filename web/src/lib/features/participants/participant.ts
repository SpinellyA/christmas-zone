import type { PublicLocation } from '#lib/features/locations/publicLocation.ts';

/** Invited: the Host made the invite, but the code hasn't been used yet. Joined: officially in. */
export type ParticipantStatus = 'Invited' | 'Joined';

/** Someone on the guest list: their gamer tag, their full name and (maybe) a photo. */
export interface Participant {
	/** Made from the tag when they were invited, and never changes. Used in URLs. */
	readonly slug: string;
	/** Their gamer tag ("Mika"): the name the site shows first. */
	readonly tag: string;
	readonly fullName: string;
	/** A square photo, ready to put in an <img>; null until the Host adds one. */
	readonly photoUrl: string | null;
	readonly status: ParticipantStatus;
	/** When they first entered their code (ms since 1970, UTC); null while invited. */
	readonly joinedAt: number | null;
	/**
	 * Their glow colour, `#rrggbb` in lower case, always bright enough to glow on black.
	 * They pick it themselves (the Host can too); new people get a distinct one from `glowPalette`.
	 * Their avatar glows in it, and so does their tower in the city.
	 */
	readonly color: string;
	/** They live at the TCZ House: the House is their light, and they have no tower of their own. */
	readonly livesAtHouse: boolean;
	/**
	 * Where their light stands, already blurred by the server, with its neighbourhood. Null when the Host hasn't
	 * placed them (they keep an automatic district spot) and always null for House residents.
	 */
	readonly location: PublicLocation | null;
}

/** Officially in: they've entered their invite code at least once. */
export function hasJoined(person: Participant): boolean {
	return person.status === 'Joined';
}
