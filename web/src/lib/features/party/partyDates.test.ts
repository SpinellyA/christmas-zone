import { describe, expect, it } from 'vitest';
import { cityLitFraction } from '#lib/features/city-lights/cityLitFraction.ts';
import { cityBuildAt } from '#lib/features/city-3d/cityBuild.ts';
import { InMemoryEventService } from '#lib/features/events/inMemoryEventService.ts';
import { InMemoryParticipantService } from '#lib/features/participants/inMemoryParticipantService.ts';
import { DAY } from '#lib/shared/time/duration.ts';
import { at } from '#lib/shared/time/partyTime.ts';
import { countdownUntil } from './countdown.ts';
import { InMemoryPartyService } from './inMemoryPartyService.ts';
import { LiveParty } from './liveParty.svelte.ts';
import { draftOfPartyDates, endsNextDay, partyDatesFrom } from './partyDatesDraft.ts';
import { partySeed } from './partySeed.ts';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('the party-dates form', () => {
	it('reads the party back as a date and two clock times', () => {
		expect(draftOfPartyDates(partySeed)).toEqual({ date: '2026-12-26', startClock: '19:00', endClock: '03:00' });
	});

	it('an end at or before the start time is after midnight, the next day', () => {
		const draft = { date: '2026-12-26', startClock: '19:00', endClock: '02:00' };

		expect(endsNextDay(draft)).toBe(true);
		expect(partyDatesFrom(draft)).toEqual({ startsAt: at(2026, 12, 26, 19, 0), endsAt: at(2026, 12, 27, 2, 0) });
	});

	it('an end later the same evening stays on the day', () => {
		const draft = { date: '2026-12-27', startClock: '18:00', endClock: '23:30' };

		expect(endsNextDay(draft)).toBe(false);
		expect(partyDatesFrom(draft)?.endsAt).toBe(at(2026, 12, 27, 23, 30));
	});

	it('needs a date and both times', () => {
		expect(partyDatesFrom({ date: '', startClock: '19:00', endClock: '02:00' })).toBeNull();
	});
});

describe('a party-date change reaches every page', () => {
	function wired() {
		const party = new InMemoryPartyService();
		const events = new InMemoryEventService({
			party,
			participants: new InMemoryParticipantService(),
			now: () => 0
		});
		party.link({
			firstEventStartingFrom: (minutes) => events.firstEventStartingFrom(minutes),
			giftExchangeOffsetMinutes: () => events.giftExchangeOffsetMinutes(),
			secretSantaDrawAt: () => partySeed.secretSantaDrawOn
		});
		const live = new LiveParty(party);
		live.follow();
		return { party, events, live };
	}

	it('the live details follow the Host, so the countdown counts to the new start', async () => {
		const { party, live } = wired();
		const now = at(2026, 12, 20, 19, 0);
		const before = countdownUntil(now, live.or(partySeed).startsAt);

		await party.setDates(partySeed.startsAt + DAY, partySeed.endsAt + DAY);
		await settle();
		const after = countdownUntil(now, live.or(partySeed).startsAt);

		expect(before.days).toBe(6);
		expect(after.days).toBe(7);
	});

	it('the city lights and the city build follow the new date too', async () => {
		const { party, live } = wired();
		const onTheNight = at(2026, 12, 26, 20, 0);

		expect(cityLitFraction(onTheNight, live.or(partySeed))).toBe(1);
		await party.setDates(partySeed.startsAt + 2 * DAY, partySeed.endsAt + 2 * DAY);
		await settle();

		expect(cityLitFraction(onTheNight, live.or(partySeed))).toBeLessThan(1);
		expect(cityBuildAt(onTheNight, live.or(partySeed)).built).toBeLessThan(1);
	});

	it('and the program: every event keeps its place after the doors', async () => {
		const { party, events } = wired();

		await party.setDates(at(2026, 12, 27, 18, 0), at(2026, 12, 28, 2, 0));

		expect((await events.getEvent('dinner'))!.startsAt).toBe(at(2026, 12, 27, 18, 45));
	});

	it('a Host write answered with the details is used straight away', () => {
		const { live } = wired();
		const moved = { ...partySeed, startsAt: at(2026, 12, 27, 19, 0) };

		live.set(moved);

		expect(live.or(partySeed).startsAt).toBe(moved.startsAt);
	});
});
