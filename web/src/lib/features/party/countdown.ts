import { DAY, MINUTE, SECOND } from '#lib/shared/time/duration.ts';
import { manilaDayNumber, type Instant } from '#lib/shared/time/partyTime.ts';

export interface Countdown {
	readonly days: number;
	readonly hours: number;
	readonly minutes: number;
	readonly seconds: number;
	/** Milliseconds left, never negative. */
	readonly remaining: number;
	readonly isFinished: boolean;
	readonly isUnderADay: boolean;
	readonly isUnderAMinute: boolean;
}

/** Splits the time left until `target` into days, hours, minutes and seconds. Never negative. */
export function countdownUntil(now: Instant, target: Instant): Countdown {
	const remaining = Math.max(0, target - now);
	// Round up to whole seconds so the display shows 00:00:01 until the very last moment, not 00:00:00.
	const wholeSeconds = Math.ceil(remaining / SECOND);
	const isFinished = remaining <= 0;
	return {
		days: Math.floor(wholeSeconds / 86400),
		hours: Math.floor(wholeSeconds / 3600) % 24,
		minutes: Math.floor(wholeSeconds / 60) % 60,
		seconds: wholeSeconds % 60,
		remaining,
		isFinished,
		isUnderADay: !isFinished && remaining < DAY,
		isUnderAMinute: !isFinished && remaining < MINUTE
	};
}

/** "Tonight." if the party is later today (Manila time), otherwise "Tomorrow night.". */
export function countdownDayLabel(now: Instant, target: Instant): string {
	return manilaDayNumber(now) === manilaDayNumber(target) ? 'Tonight.' : 'Tomorrow night.';
}
