/**
 * Party times are always shown in Manila time (UTC+8, no daylight saving),
 * whatever time zone the viewer's phone is set to.
 *
 * A moment in time is an `Instant`: milliseconds since 1970-01-01 UTC (what `Date.now()` returns).
 * Formatting is done by hand rather than with `Intl`, so the output is identical on every device
 * and in the build (prerendering) as in the browser.
 */
export type Instant = number;

export const ZONE_LABEL = 'PHT';

const HOUR_MS = 60 * 60 * 1000;
export const MANILA_OFFSET_MS = 8 * HOUR_MS;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** A Manila wall-clock time, e.g. `at(2026, 12, 26, 19, 0)` is 7:00 PM on Dec 26 in Manila. Month is 1-based. */
export function at(
	year: number,
	month: number,
	day: number,
	hour: number,
	minute: number
): Instant {
	return Date.UTC(year, month - 1, day, hour, minute) - MANILA_OFFSET_MS;
}

/** The calendar parts of a moment as a Manila clock shows them. */
export function manilaParts(value: Instant) {
	const shifted = new Date(value + MANILA_OFFSET_MS);
	return {
		year: shifted.getUTCFullYear(),
		month: shifted.getUTCMonth() + 1,
		day: shifted.getUTCDate(),
		weekday: shifted.getUTCDay(),
		hour: shifted.getUTCHours(),
		minute: shifted.getUTCMinutes(),
		second: shifted.getUTCSeconds()
	};
}

/** The Manila calendar day as a comparable number, e.g. 20261226. */
export function manilaDayNumber(value: Instant): number {
	const { year, month, day } = manilaParts(value);
	return year * 10000 + month * 100 + day;
}

function twoDigits(value: number): string {
	return value.toString().padStart(2, '0');
}

function clock(value: Instant, withSeconds: boolean): string {
	const { hour, minute, second } = manilaParts(value);
	const hour12 = hour % 12 === 0 ? 12 : hour % 12;
	const suffix = hour < 12 ? 'AM' : 'PM';
	const seconds = withSeconds ? `:${twoDigits(second)}` : '';
	// A non-breaking space, so "10:15" and "PM" never land on different lines.
	return `${hour12}:${twoDigits(minute)}${seconds}${NBSP}${suffix}`;
}

/** Joins a clock time to its AM/PM so the pair always wraps as one unit. */
export const NBSP = ' ';

/** "7:00 PM" (with a non-breaking space) */
export function time(value: Instant): string {
	return clock(value, false);
}

/** "7:00:05 PM" */
export function timeWithSeconds(value: Instant): string {
	return clock(value, true);
}

/** "Dec 23" */
export function shortDate(value: Instant): string {
	const { month, day } = manilaParts(value);
	return `${MONTHS[month - 1]} ${day}`;
}

/** "Saturday" */
export function weekday(value: Instant): string {
	return WEEKDAYS[manilaParts(value).weekday];
}

/** "Wed, Dec 23" */
export function dayAndDate(value: Instant): string {
	return `${weekday(value).slice(0, 3)}, ${shortDate(value)}`;
}

/** "Dec 23, 7:00 PM" */
export function dateAndTime(value: Instant): string {
	return `${shortDate(value)}, ${time(value)}`;
}

/** The year of the moment in Manila, e.g. 2026. */
export function year(value: Instant): number {
	return manilaParts(value).year;
}

/** ISO 8601 with the Manila offset, for `<time datetime>`: "2026-12-26T19:00:00+08:00". */
export function isoInManila(value: Instant): string {
	const { year, month, day, hour, minute, second } = manilaParts(value);
	return `${year}-${twoDigits(month)}-${twoDigits(day)}T${twoDigits(hour)}:${twoDigits(minute)}:${twoDigits(second)}+08:00`;
}
