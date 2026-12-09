import { DAY } from '#lib/shared/time/duration.ts';
import { at as manilaAt, type Instant } from '#lib/shared/time/partyTime.ts';

/**
 * The one place the party date lives. Every mock time on the night is built from it,
 * so moving the party means changing `PARTY_DATE` and nothing else.
 */
export const PARTY_DATE = { year: 2026, month: 12, day: 26 } as const;

/**
 * A time on the party night, in Manila time. Hours before noon roll over to the
 * next morning, so `partyNightAt(1, 0)` means 1:00 AM after the party, not before it.
 */
export function partyNightAt(hour: number, minute: number): Instant {
	const dayOffset = hour < 12 ? 1 : 0;
	return manilaAt(PARTY_DATE.year, PARTY_DATE.month, PARTY_DATE.day + dayOffset, hour, minute);
}

/** The same clock time a number of days before the party night. */
export function daysBeforePartyNight(days: number, hour: number, minute: number): Instant {
	return partyNightAt(hour, minute) - days * DAY;
}
