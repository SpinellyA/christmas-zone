import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
import { DAY, HOUR } from '#lib/shared/time/duration.ts';
import { shortDate, time, type Instant } from '#lib/shared/time/partyTime.ts';

/**
 * The build-time scrubber under the landing page's city: one track from a month out, through the night, to the
 * morning after. Its value runs in steps: one a day through the month, then shorter steps through the party.
 * It only ever changes what the city shows, never any real data.
 */

/** The track's ends and where each part of it starts. */
export const SCRUB_MONTH_DAYS = 30;
export const SCRUB_MIN = 0;
/** Doors open: the night starts here. */
export const SCRUB_NIGHT = SCRUB_MONTH_DAYS;
/** The party's over: "after" starts here. */
export const SCRUB_AFTER = SCRUB_NIGHT + 10;
export const SCRUB_MAX = SCRUB_AFTER + 4;
/** How long "after" runs, from the party's end into the morning. */
const AFTER_SPAN = 6 * HOUR;

/** Left alone (a keyboard user stops pressing keys) this long, the scrubber springs back to now. */
export const SPRING_BACK_IDLE_MS = 3000;
/** How long the spring back takes. */
export const SPRING_BACK_SECONDS = 0.7;

/** The moment a track value stands for. */
export function instantAtScrub(value: number, party: PartyDetails): Instant {
	const clamped = Math.min(SCRUB_MAX, Math.max(SCRUB_MIN, value));
	if (clamped <= SCRUB_NIGHT) {
		return party.startsAt - (SCRUB_NIGHT - clamped) * DAY;
	}
	if (clamped <= SCRUB_AFTER) {
		const share = (clamped - SCRUB_NIGHT) / (SCRUB_AFTER - SCRUB_NIGHT);
		return party.startsAt + share * (party.endsAt - party.startsAt);
	}
	const share = (clamped - SCRUB_AFTER) / (SCRUB_MAX - SCRUB_AFTER);
	return party.endsAt + share * AFTER_SPAN;
}

/** Where a moment sits on the track: the inverse of `instantAtScrub`, held at the ends. */
export function scrubAtInstant(instant: Instant, party: PartyDetails): number {
	if (instant <= party.startsAt) {
		return Math.max(SCRUB_MIN, SCRUB_NIGHT - (party.startsAt - instant) / DAY);
	}
	if (instant <= party.endsAt) {
		return SCRUB_NIGHT + ((instant - party.startsAt) / (party.endsAt - party.startsAt)) * (SCRUB_AFTER - SCRUB_NIGHT);
	}
	return Math.min(SCRUB_MAX, SCRUB_AFTER + ((instant - party.endsAt) / AFTER_SPAN) * (SCRUB_MAX - SCRUB_AFTER));
}

/** What a place on the track reads as: a date or time for the mono plate, and the words beside it. */
export interface ScrubReading {
	/** A date or a time, set in mono. */
	readonly stamp: string;
	/** A count, set in mono, or null. */
	readonly count: number | null;
	/** The words after the count. */
	readonly words: string;
	/** The whole reading as one sentence, for a screen reader (aria-valuetext). */
	readonly spoken: string;
}

export function readScrub(value: number, party: PartyDetails): ScrubReading {
	const instant = instantAtScrub(value, party);
	if (value < SCRUB_NIGHT) {
		const days = Math.max(1, Math.round(SCRUB_NIGHT - value));
		const words = days === 1 ? 'day to go' : 'days to go';
		const spoken = `${days} ${days === 1 ? 'day' : 'days'} before the party, ${shortDate(instant)}`;
		return { stamp: shortDate(instant), count: days, words, spoken };
	}
	if (value < SCRUB_AFTER) {
		const words = value < SCRUB_NIGHT + 0.5 ? 'Doors open' : "The party's on";
		return { stamp: time(instant), count: null, words, spoken: `${words}, ${time(instant)}` };
	}
	const words = value < SCRUB_AFTER + 0.5 ? "The party's over" : 'The morning after';
	return { stamp: time(instant), count: null, words, spoken: `${words}, ${time(instant)}` };
}

/**
 * Where the spring back has got to, `elapsed` seconds after letting go at `from`, heading for `to` (now):
 * a quick exponential ease-out that lands exactly on `to`.
 */
export function springBackValue(from: number, to: number, elapsed: number, seconds = SPRING_BACK_SECONDS): number {
	if (elapsed >= seconds) {
		return to;
	}
	const progress = Math.max(0, elapsed) / seconds;
	const eased = 1 - Math.pow(2, -10 * progress);
	return from + (to - from) * eased;
}
