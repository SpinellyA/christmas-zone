import type { PotluckSeat } from './potluckSeat.ts';

/** Who's looking at the table: their slug and whether they're the Host. */
export interface PotluckViewer {
	readonly slug: string;
	readonly isHost: boolean;
}

export const ALREADY_CLAIMED = 'Someone just claimed that seat. Pick another one.';
export const NOT_YOUR_CLAIM = "That seat isn't yours.";
export const CANNOT_DELETE =
	'Only whoever opened a seat (while nobody has claimed it) or the Host can remove it.';
export const SAY_WHAT_IT_IS = 'Say what it is first.';
export const LABEL_TOO_LONG = 'Keep it under 60 characters.';
export const PRICE_OUT_OF_RANGE = 'A price is a whole number of pesos from 0 to 1,000,000.';

/**
 * The potluck's permissions, the same as the API's: what each person may do to a seat, given whether the tab is
 * locked. Opening a seat works while locked; claims, prices and waivers don't.
 */
export function canClaim(seat: PotluckSeat, locked: boolean): boolean {
	return seat.claimedBySlug === null && !locked;
}

/** Your own claim: change the price or the waiver, or give it back. */
export function canChangeClaim(seat: PotluckSeat, viewer: PotluckViewer, locked: boolean): boolean {
	return seat.claimedBySlug === viewer.slug && !locked;
}

/** The opener while nobody has claimed it, or the Host (but a claimed seat stays while the tab is locked). */
export function canRemove(seat: PotluckSeat, viewer: PotluckViewer, locked: boolean): boolean {
	const isUnclaimedOpener = seat.claimedBySlug === null && seat.openedBySlug === viewer.slug;
	if (!viewer.isHost && !isUnclaimedOpener) {
		return false;
	}
	return !(seat.claimedBySlug !== null && locked);
}

/** What's wrong with a new seat's label and price; null when it's fine. */
export function seatProblem(label: string, price: number | null): { field: 'label' | 'price'; message: string } | null {
	if (!label.trim()) {
		return { field: 'label', message: SAY_WHAT_IT_IS };
	}
	if (label.trim().length > 60) {
		return { field: 'label', message: LABEL_TOO_LONG };
	}
	if (price === null || !Number.isInteger(price) || price < 0 || price > 1_000_000) {
		return { field: 'price', message: PRICE_OUT_OF_RANGE };
	}
	return null;
}
