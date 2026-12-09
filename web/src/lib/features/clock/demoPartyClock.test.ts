import { describe, expect, it } from 'vitest';
import { daysBeforePartyNight, partyNightAt } from '#lib/features/party/partyNight.ts';
import { SECOND } from '#lib/shared/time/duration.ts';
import { ManualTimeProvider } from '#lib/shared/time/manualTimeProvider.ts';
import { time } from '#lib/shared/time/partyTime.ts';
import { DemoPartyClock } from './demoPartyClock.ts';

const realNow = Date.UTC(2026, 10, 21, 6, 30);

describe('DemoPartyClock', () => {
	it('starts on real time, shown in Manila time', () => {
		const clock = new DemoPartyClock(new ManualTimeProvider(realNow));

		expect(clock.preset).toBe('RealTime');
		expect(clock.now).toBe(realNow);
		expect(time(clock.now)).toBe('2:30\u00a0PM'); // 06:30 UTC is 2:30\u00a0PM in Manila
	});

	it('a preset jumps to its moment', () => {
		const clock = new DemoPartyClock(new ManualTimeProvider(realNow));
		clock.usePreset('MidParty');

		expect(clock.now).toBe(partyNightAt(21, 55));
	});

	it('the clock keeps ticking after a jump', () => {
		const timeProvider = new ManualTimeProvider(realNow);
		const clock = new DemoPartyClock(timeProvider);
		clock.usePreset('PartyTomorrow');

		timeProvider.advance(90 * SECOND);

		expect(clock.now).toBe(daysBeforePartyNight(1, 19, 1) + 30 * SECOND);
	});

	it('switching back to real time drops the shift and raises the event', () => {
		const clock = new DemoPartyClock(new ManualTimeProvider(realNow));
		let raised = 0;
		clock.onPresetChanged(() => raised++);

		clock.usePreset('AfterParty');
		clock.usePreset('RealTime');

		expect(clock.now).toBe(realNow);
		expect(raised).toBe(2);
	});
});
