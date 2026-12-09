import { cityLitFraction, EVE_LIT, MIN_LIT } from '#lib/features/city-lights/cityLitFraction.ts';
import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
import { partyPhaseAt } from '#lib/features/party/partyPhase.ts';
import type { Instant } from '#lib/shared/time/partyTime.ts';

/** How far along the city is: how much of it stands, and how much of it is lit. */
export interface CityBuild {
	/** The share of buildings that are finished, 0 to 1. Buildings with a lower rank are finished first. */
	readonly built: number;
	/** The share of lights switched on, 0 to 1: the same number the flat overlook uses. */
	readonly lit: number;
}

/** However far away the party is, this much of the city already stands. */
export const MIN_BUILT = 0.38;
/** Buildings just past the finished share are going up: this much of the rank range is under construction. */
export const RISING_BAND = 0.1;

/**
 * The city builds itself as the party nears. It follows the same countdown as the lights: a month out it's a
 * partial skyline, it fills in over the last weeks, and from the moment the doors open it all stands.
 * After the party it stays built; only the lights go to bed.
 */
export function cityBuildAt(now: Instant, party: PartyDetails): CityBuild {
	const lit = cityLitFraction(now, party);
	if (partyPhaseAt(now, party) !== 'Before') {
		return { built: 1, lit };
	}
	const progress = Math.min(1, Math.max(0, (lit - MIN_LIT) / (EVE_LIT - MIN_LIT)));
	return { built: round(MIN_BUILT + (1 - MIN_BUILT) * progress), lit };
}

/**
 * How many storeys of a building stand at a given built share: all of them once its rank is passed, a share of
 * them while it's in the rising band, none (a marked-out plot) before that.
 */
export function storeysStanding(floors: number, rank: number, built: number): number {
	if (rank < built) {
		return floors;
	}
	const rising = 1 - (rank - built) / RISING_BAND;
	// The tiny nudge keeps float error (0.55 - 0.5 isn't quite 0.05) from losing a storey.
	return rising <= 0 ? 0 : Math.floor(floors * rising + 1e-9);
}

/** A window is on when its building is finished and its rank is under the lit share. */
export function isWindowOn(storeys: number, floors: number, windowRank: number, lit: number): boolean {
	return storeys >= floors && windowRank < lit;
}

function round(value: number): number {
	return Math.round(value * 1000) / 1000;
}
