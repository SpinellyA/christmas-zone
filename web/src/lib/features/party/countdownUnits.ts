import type { Countdown } from './countdown.ts';

/** One block of the countdown: "05" over "hours". */
export interface CountdownUnit {
	readonly label: string;
	readonly digits: string;
	/** The seconds block in the last minute: it turns mint. */
	readonly isUrgent: boolean;
}

function twoDigits(value: number): string {
	return value.toString().padStart(2, '0');
}

export function countdownUnits(value: Countdown, hideDays = false): CountdownUnit[] {
	const units: CountdownUnit[] = [];
	if (!hideDays) {
		units.push({ label: 'Days', digits: twoDigits(value.days), isUrgent: false });
	}
	units.push({ label: 'Hours', digits: twoDigits(value.hours), isUrgent: false });
	units.push({ label: 'Minutes', digits: twoDigits(value.minutes), isUrgent: false });
	units.push({
		label: 'Seconds',
		digits: twoDigits(value.seconds),
		isUrgent: value.isUnderAMinute
	});
	return units;
}

/** What a screen reader hears instead of the individual digits. */
export function countdownSpokenLabel(value: Countdown): string {
	return `${value.days} days, ${value.hours} hours, ${value.minutes} minutes and ${value.seconds} seconds to go`;
}
