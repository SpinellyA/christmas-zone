import type { PartyPhase } from '#lib/features/party/partyPhase.ts';

/** How long the TCZ House light takes to blaze up when the doors open. */
export const BLAZE_DURATION_MS = 1800;

/**
 * The house light blazes up only when you watch the countdown run out on its own.
 * Jumping in time with the demo menu skips it.
 */
export function shouldBlaze(
	previousPhase: PartyPhase,
	phase: PartyPhase,
	jumpedInTime: boolean
): boolean {
	return !jumpedInTime && previousPhase === 'Before' && phase === 'Live';
}
