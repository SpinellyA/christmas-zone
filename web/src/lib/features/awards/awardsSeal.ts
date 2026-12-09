import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { Award } from './award.ts';

/** The awards stay sealed until the ceremony, by the party clock. */
export function areAwardsUnsealed(now: Instant, party: PartyDetails): boolean {
	return now >= party.awardsRevealAt;
}

/**
 * True once the winners are actually known here. On the mock data they always are; with the API they only
 * arrive once the server's clock passes the reveal, whatever this device's clock says.
 */
export function areWinnersKnown(awards: readonly Award[]): boolean {
	return awards.every((award) => award.winnerSlug !== undefined);
}
