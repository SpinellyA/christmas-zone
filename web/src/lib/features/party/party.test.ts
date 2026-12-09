import { describe, expect, it } from 'vitest';
import { DemoPartyClock } from '#lib/features/clock/demoPartyClock.ts';
import type { ClockPreset } from '#lib/features/clock/clockPreset.ts';
import { HOUR, MINUTE, SECOND } from '#lib/shared/time/duration.ts';
import { ManualTimeProvider } from '#lib/shared/time/manualTimeProvider.ts';
import { at } from '#lib/shared/time/partyTime.ts';
import { countdownDayLabel, countdownUntil } from './countdown.ts';
import { countdownSpokenLabel, countdownUnits } from './countdownUnits.ts';
import { daysBeforePartyNight, partyNightAt } from './partyNight.ts';
import { partyPhaseAt, type PartyPhase } from './partyPhase.ts';
import { partySeed } from './partySeed.ts';

describe('partyNightAt', () => {
	it('evening times fall on the party date', () => {
		expect(partyNightAt(19, 0)).toBe(at(2026, 12, 26, 19, 0));
	});

	it('times after midnight roll over to the next morning', () => {
		expect(partyNightAt(3, 0)).toBe(at(2026, 12, 27, 3, 0));
	});

	it('days before counts back from the party night', () => {
		expect(daysBeforePartyNight(1, 19, 0)).toBe(at(2026, 12, 25, 19, 0));
	});

	it('the party starts and ends on the real night', () => {
		expect(partySeed.startsAt).toBe(at(2026, 12, 26, 19, 0));
		expect(partySeed.endsAt).toBe(at(2026, 12, 27, 3, 0));
	});
});

describe('countdownUntil', () => {
	const partyStart = at(2026, 12, 23, 19, 0);
	const span = (days: number, hours: number, minutes: number, seconds: number) =>
		days * 24 * HOUR + hours * HOUR + minutes * MINUTE + seconds * SECOND;

	it('splits the time left into days, hours, minutes and seconds', () => {
		const countdown = countdownUntil(partyStart - span(32, 5, 4, 3), partyStart);

		expect([countdown.days, countdown.hours, countdown.minutes, countdown.seconds]).toEqual([
			32, 5, 4, 3
		]);
		expect(countdown.isUnderADay).toBe(false);
		expect(countdown.isFinished).toBe(false);
	});

	it('the "party is tomorrow" preset is exactly one day away', () => {
		const countdown = countdownUntil(at(2026, 12, 22, 19, 0), partyStart);

		expect(countdown.days).toBe(1);
		expect(countdown.hours).toBe(0);
		expect(countdown.isUnderADay).toBe(false);
	});

	it('under a day and under a minute are flagged', () => {
		const almostTime = countdownUntil(partyStart - 42 * SECOND, partyStart);
		const tonight = countdownUntil(partyStart - 5 * HOUR, partyStart);

		expect(almostTime.isUnderAMinute).toBe(true);
		expect(almostTime.isUnderADay).toBe(true);
		expect(tonight.isUnderADay).toBe(true);
		expect(tonight.isUnderAMinute).toBe(false);
	});

	it('partial seconds round up, so zero only shows at the start', () => {
		const countdown = countdownUntil(partyStart - 300, partyStart);

		expect(countdown.seconds).toBe(1);
		expect(countdown.isFinished).toBe(false);
	});

	it('after the start the countdown stays at zero', () => {
		const countdown = countdownUntil(partyStart + 5 * MINUTE, partyStart);

		expect([countdown.days, countdown.hours, countdown.minutes, countdown.seconds]).toEqual([
			0, 0, 0, 0
		]);
		expect(countdown.isFinished).toBe(true);
		expect(countdown.isUnderADay).toBe(false);
	});

	it('the day label says tonight on the day and tomorrow night the day before', () => {
		expect(countdownDayLabel(at(2026, 12, 23, 9, 0), partyStart)).toBe('Tonight.');
		expect(countdownDayLabel(at(2026, 12, 22, 21, 0), partyStart)).toBe('Tomorrow night.');
	});

	it('the day label uses Manila time even when now comes from another zone', () => {
		// 2026-12-23 01:00 UTC is already 09:00 on Dec 23 in Manila.
		expect(countdownDayLabel(Date.UTC(2026, 11, 23, 1, 0), partyStart)).toBe('Tonight.');
	});
});

describe('countdownUnits', () => {
	it('pads each unit to two digits and only the seconds turn urgent in the last minute', () => {
		const units = countdownUnits(countdownUntil(0, 42 * SECOND));

		expect(units.map((u) => u.digits)).toEqual(['00', '00', '00', '42']);
		expect(units.map((u) => u.isUrgent)).toEqual([false, false, false, true]);
	});

	it('can hide the days and reads naturally to a screen reader', () => {
		const countdown = countdownUntil(0, 2 * HOUR + 5 * SECOND);

		expect(countdownUnits(countdown, true).map((u) => u.label)).toEqual([
			'Hours',
			'Minutes',
			'Seconds'
		]);
		expect(countdownSpokenLabel(countdown)).toBe('0 days, 2 hours, 0 minutes and 5 seconds to go');
	});
});

describe('partyPhaseAt', () => {
	const november = Date.UTC(2026, 10, 21, 6, 0);

	it.each([
		['PartyTomorrow', 'Before'],
		['MidParty', 'Live'],
		['AfterParty', 'After']
	] as [ClockPreset, PartyPhase][])('the %s preset lands in the %s phase', (preset, expected) => {
		const clock = new DemoPartyClock(new ManualTimeProvider(november));
		clock.usePreset(preset);

		expect(partyPhaseAt(clock.now, partySeed)).toBe(expected);
	});

	it('real time in November is before the party', () => {
		const clock = new DemoPartyClock(new ManualTimeProvider(november));

		expect(partyPhaseAt(clock.now, partySeed)).toBe('Before');
	});

	it('the party goes live exactly at the start and ends exactly at the end', () => {
		expect(partyPhaseAt(partySeed.startsAt - 1, partySeed)).toBe('Before');
		expect(partyPhaseAt(partySeed.startsAt, partySeed)).toBe('Live');
		expect(partyPhaseAt(partySeed.endsAt - 1, partySeed)).toBe('Live');
		expect(partyPhaseAt(partySeed.endsAt, partySeed)).toBe('After');
	});
});
