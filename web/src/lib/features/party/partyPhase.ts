import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { PartyDetails } from './partyDetails.ts';

export type PartyPhase = 'Before' | 'Live' | 'After';

export function partyPhaseAt(now: Instant, party: PartyDetails): PartyPhase {
	if (now < party.startsAt) {
		return 'Before';
	}
	return now < party.endsAt ? 'Live' : 'After';
}
