import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
import { partyPhaseAt } from '#lib/features/party/partyPhase.ts';
import { DAY } from '#lib/shared/time/duration.ts';
import type { Instant } from '#lib/shared/time/partyTime.ts';

/** The city always glitters: this much is lit however far away the party is. */
export const MIN_LIT = 0.3;
/** The city starts filling in this long before the doors open. */
export const DUSK_WINDOW = 45 * DAY;
/** The most the city fills in before the doors open: the rest switches on with the house at 7 PM. */
export const EVE_LIT = 0.9;
/** After the party, most of the city has gone to bed. */
export const AFTER_LIT = 0.3;
/** How sharply the switch-on bends toward the night: gentle weeks out, quicker in the last days. */
const CURVE = 1.6;

/**
 * How much of the city is lit right now, from 0 to 1. It follows the countdown: already glittering a month out
 * (about 40%), filling in over the last weeks, nearly full on the day, and the last tenth switching on with the doors.
 */
export function cityLitFraction(now: Instant, party: PartyDetails): number {
	const phase = partyPhaseAt(now, party);
	if (phase === 'Live') {
		return 1;
	}
	if (phase === 'After') {
		return AFTER_LIT;
	}
	const remaining = Math.min(party.startsAt - now, DUSK_WINDOW);
	const progress = 1 - remaining / DUSK_WINDOW;
	const fraction = MIN_LIT + (EVE_LIT - MIN_LIT) * Math.pow(progress, CURVE);
	// Rounded down, so the city only ever fills in as the clock runs.
	return Math.floor(fraction * 1000) / 1000;
}

/** The TCZ House light: waiting before the party, blazing while it's on, embers after. */
export type HouseLightState = 'waiting' | 'blazing' | 'embers';

export function houseLightStateAt(now: Instant, party: PartyDetails): HouseLightState {
	const phase = partyPhaseAt(now, party);
	if (phase === 'Live') {
		return 'blazing';
	}
	return phase === 'After' ? 'embers' : 'waiting';
}
