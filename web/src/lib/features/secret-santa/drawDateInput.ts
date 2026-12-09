import { at, manilaParts, type Instant } from '#lib/shared/time/partyTime.ts';

/** "2026-12-09T20:00": a moment as Manila time, the way `<input type="datetime-local">` reads it. */
export function dateTimeInputOf(value: Instant): string {
	const { year, month, day, hour, minute } = manilaParts(value);
	return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}`;
}

/** The moment a `datetime-local` value means in Manila time; null when it isn't one. */
export function instantFromDateTimeInput(text: string): Instant | null {
	const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(text.trim());
	if (!match) {
		return null;
	}
	const [, year, month, day, hour, minute] = match.map(Number);
	return at(year, month, day, hour, minute);
}

function pad(value: number): string {
	return value.toString().padStart(2, '0');
}
