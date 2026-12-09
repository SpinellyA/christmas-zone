import { DAY, MINUTE } from '#lib/shared/time/duration.ts';
import { at, manilaParts, type Instant } from '#lib/shared/time/partyTime.ts';

/**
 * Event times. The API stores an event as "minutes after the party starts" and sends real times; the Host's form picks
 * a clock time on the party night. A time earlier than the party's own start is after midnight (the next day), so
 * "00:30" on a party that starts at 7 PM means half past midnight.
 */

/** "19:05": a Manila clock time in 24-hour form, as `<input type="time">` reads and writes it. */
export function clockTimeOf(value: Instant): string {
	const { hour, minute } = manilaParts(value);
	return `${pad(hour)}:${pad(minute)}`;
}

/** Minutes since midnight of "19:05" (1145), or null when it isn't a clock time. */
export function minutesOfClock(clock: string): number | null {
	const match = /^(\d{1,2}):(\d{2})$/.exec(clock.trim());
	if (!match) {
		return null;
	}
	const hour = Number(match[1]);
	const minute = Number(match[2]);
	return hour < 24 && minute < 60 ? hour * 60 + minute : null;
}

/**
 * The real moment a clock time means on the party night: on the party's date, or the next day when it's earlier
 * than the party's start time (past midnight). Null for something that isn't a clock time.
 */
export function startOnPartyNight(clock: string, partyStartsAt: Instant): Instant | null {
	const minutes = minutesOfClock(clock);
	if (minutes === null) {
		return null;
	}
	const party = manilaParts(partyStartsAt);
	const partyMinutes = party.hour * 60 + party.minute;
	const sameDay = at(party.year, party.month, party.day, 0, 0) + minutes * MINUTE;
	return minutes < partyMinutes ? sameDay + DAY : sameDay;
}

/** Whole minutes after the party's start (rounded, as the API does). Negative before the party. */
export function offsetMinutesOf(partyStartsAt: Instant, value: Instant): number {
	const minutes = (value - partyStartsAt) / MINUTE;
	// Math.round rounds -0.5 up; the API rounds halves away from zero.
	return Math.sign(minutes) * Math.round(Math.abs(minutes));
}

/** When something that starts this many minutes into the party happens, for a party starting at `partyStartsAt`. */
export function startAtOffset(partyStartsAt: Instant, offsetMinutes: number): Instant {
	return partyStartsAt + offsetMinutes * MINUTE;
}

/** The party's length in whole minutes. */
export function partyLengthMinutes(partyStartsAt: Instant, partyEndsAt: Instant): number {
	return Math.floor((partyEndsAt - partyStartsAt) / MINUTE);
}

/** An event starts from the very start of the party and before its end (it may run past the end). */
export function startsWithinParty(offsetMinutes: number, lengthMinutes: number): boolean {
	return offsetMinutes >= 0 && offsetMinutes < lengthMinutes;
}

/** "1 h 30 min", "45 min", "2 h". */
export function durationLabel(minutes: number): string {
	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;
	if (hours === 0) {
		return `${rest}min`;
	}
	// Tight units: in Overpass Mono every space is a full cell wide, so "1 h" reads as "1  h".
	return rest === 0 ? `${hours}h` : `${hours}h ${rest}min`;
}

function pad(value: number): string {
	return value.toString().padStart(2, '0');
}
