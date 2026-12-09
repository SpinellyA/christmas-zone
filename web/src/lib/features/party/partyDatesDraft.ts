import { minutesOfClock, clockTimeOf } from '#lib/features/events/eventTime.ts';
import { DAY, MINUTE } from '#lib/shared/time/duration.ts';
import { at, manilaParts, type Instant } from '#lib/shared/time/partyTime.ts';
import type { PartyDetails } from './partyDetails.ts';

/** The Host's party-dates form: the night's date, and the clock times it starts and ends (Manila time). */
export interface PartyDatesDraft {
	/** "2026-12-26", as `<input type="date">` reads it. */
	date: string;
	startClock: string;
	endClock: string;
}

export function draftOfPartyDates(party: Pick<PartyDetails, 'startsAt' | 'endsAt'>): PartyDatesDraft {
	const { year, month, day } = manilaParts(party.startsAt);
	return {
		date: `${year}-${pad(month)}-${pad(day)}`,
		startClock: clockTimeOf(party.startsAt),
		endClock: clockTimeOf(party.endsAt)
	};
}

/** True when the end time is on the next morning (at or before the start's clock time). */
export function endsNextDay(draft: PartyDatesDraft): boolean {
	const start = minutesOfClock(draft.startClock);
	const end = minutesOfClock(draft.endClock);
	return start !== null && end !== null && end <= start;
}

/**
 * The real start and end. An end at or before the start's clock time is past midnight, the next day.
 * Null while the date or a time isn't filled in.
 */
export function partyDatesFrom(draft: PartyDatesDraft): { startsAt: Instant; endsAt: Instant } | null {
	const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(draft.date);
	const start = minutesOfClock(draft.startClock);
	const end = minutesOfClock(draft.endClock);
	if (!dateMatch || start === null || end === null) {
		return null;
	}
	const midnight = at(Number(dateMatch[1]), Number(dateMatch[2]), Number(dateMatch[3]), 0, 0);
	const startsAt = midnight + start * MINUTE;
	const endsAt = midnight + end * MINUTE + (end <= start ? DAY : 0);
	return { startsAt, endsAt };
}

function pad(value: number): string {
	return value.toString().padStart(2, '0');
}
