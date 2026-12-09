/**
 * The Secret Santa reveal: you press and hold, the city switches on around you, and when every light is on
 * your match's light strikes. These rules say how much of the city is lit after holding for a while.
 */

/** How long you hold before your match's light comes on. */
export const HOLD_MS = 1600;

/** The city before you start: mostly dark, a few lights here and there. */
export const DARK_CITY = 0.12;

/**
 * How much of the city is lit after holding for `heldMs`, from DARK_CITY to 1.
 * Eased in, so it starts slowly and the last lights rush on just before the reveal.
 */
export function holdLitFraction(heldMs: number): number {
	const progress = holdProgress(heldMs);
	return DARK_CITY + (1 - DARK_CITY) * progress * progress;
}

/** How far through the hold you are, 0 to 1 (drives the ring that closes around the light). */
export function holdProgress(heldMs: number): number {
	return Math.min(1, Math.max(0, heldMs / HOLD_MS));
}

export function isHoldComplete(heldMs: number): boolean {
	return heldMs >= HOLD_MS;
}
