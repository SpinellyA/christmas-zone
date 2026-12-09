import type { Instant } from '#lib/shared/time/partyTime.ts';

/** The API sends times as ISO 8601 text ("2026-12-26T11:00:00+00:00"); the app works in `Instant`s. */
export function instantFromIso(iso: string): Instant {
	const instant = Date.parse(iso);
	if (Number.isNaN(instant)) {
		throw new Error(`Not a valid date and time from the API: "${iso}"`);
	}
	return instant;
}
