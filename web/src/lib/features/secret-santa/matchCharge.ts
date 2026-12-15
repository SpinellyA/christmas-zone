/**
 * The Secret Santa reveal: press the star on the card and it charges up, then the card turns over. A click and a
 * press-and-hold do the same thing, so there's no wrong way to open it.
 */

/** How long the star charges before the card turns. */
export const CHARGE_MS = 1100;

/** How charged the star is, 0 to 1. Starts gently and rushes at the end. */
export function chargeAfter(elapsedMs: number): number {
	const progress = Math.min(1, Math.max(0, elapsedMs / CHARGE_MS));
	return progress * progress;
}

export function isCharged(elapsedMs: number): boolean {
	return elapsedMs >= CHARGE_MS;
}
