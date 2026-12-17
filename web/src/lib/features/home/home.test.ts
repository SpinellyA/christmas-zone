import { describe, expect, it } from 'vitest';
import type { PartyPhase } from '#lib/features/party/partyPhase.ts';
import { partySeed } from '#lib/features/party/partySeed.ts';
import { InMemoryEventService } from '#lib/features/events/inMemoryEventService.ts';
import type { EventType } from '#lib/features/events/eventType.ts';
import type { PartyEvent } from '#lib/features/events/partyEvent.ts';
import { InMemoryPartyService } from '#lib/features/party/inMemoryPartyService.ts';
import { InMemoryParticipantService } from '#lib/features/participants/inMemoryParticipantService.ts';
import type { SecretSantaState } from '#lib/features/secret-santa/secretSantaState.ts';
import { at } from '#lib/shared/time/partyTime.ts';
import { venueSeed } from '#lib/features/location/venueSeed.ts';
import { closingLineFor } from './closingLine.ts';
import { heroDateLine, houseLabelDetail, venueArea } from './heroLines.ts';
import { lineupLightsAt } from './lineupLights.ts';
import { lineupMomentsFrom } from './lineupMoments.ts';
import { santaNudgeFor } from './santaNudges.ts';

describe('hero lines', () => {
	it('names the night, the time and the place in one line', () => {
		expect(heroDateLine(partySeed, venueSeed)).toBe(
			'Sat, Dec 26 · 7:00\u00a0PM · The TCZ House, Busay'
		);
	});

	it('the house label follows the night', () => {
		expect(houseLabelDetail('waiting', partySeed, venueSeed)).toEqual({
			text: 'Busay, doors',
			time: '7:00\u00a0PM'
		});
		expect(houseLabelDetail('blazing', partySeed, venueSeed)).toEqual({ text: 'Live now', time: null });
		expect(houseLabelDetail('embers', partySeed, venueSeed)).toEqual({
			text: 'Lights out. What a night.',
			time: null
		});
	});

	it('an address without commas is its own area', () => {
		expect(venueArea({ ...venueSeed, address: 'Busay' })).toBe('Busay');
	});
});

describe('lineupLightsAt', () => {
	const moments = [
		{ at: at(2026, 12, 26, 19, 0), title: 'Doors open', detail: null },
		{ at: at(2026, 12, 26, 20, 0), title: 'Dinner', detail: null },
		{ at: at(2026, 12, 26, 22, 0), title: 'Gifts', detail: null }
	];
	const endsAt = at(2026, 12, 27, 3, 0);

	it('before the party every line waits in the dark', () => {
		expect(lineupLightsAt(moments, at(2026, 12, 26, 18, 0), endsAt)).toEqual([
			'upcoming',
			'upcoming',
			'upcoming'
		]);
	});

	it('during the party, earlier lines are on and the current one is sodium', () => {
		expect(lineupLightsAt(moments, at(2026, 12, 26, 20, 30), endsAt)).toEqual([
			'done',
			'now',
			'upcoming'
		]);
	});

	it('after the party every line is done', () => {
		expect(lineupLightsAt(moments, at(2026, 12, 27, 3, 30), endsAt)).toEqual([
			'done',
			'done',
			'done'
		]);
	});
});

describe('closingLineFor', () => {
	it('before the party it names the weekday of the party', () => {
		expect(closingLineFor('Before', partySeed.startsAt)).toBe('See you Saturday night.');
	});

	it.each([
		['Live', "It's happening. Right now."],
		['After', 'Same time next year?']
	] as [PartyPhase, string][])('during and after the party it changes (%s)', (phase, expected) => {
		expect(closingLineFor(phase, partySeed.startsAt)).toBe(expected);
	});
});

describe('lineupMomentsFrom', () => {
	const event = (hour: number, title: string, type: EventType, slug = title): PartyEvent =>
		({
			slug,
			title,
			type,
			startsAt: at(2026, 12, 26, hour, 0),
			endsAt: at(2026, 12, 26, hour, 30),
			sortOrder: hour
		}) as PartyEvent;

	it('back-to-back games (tournaments too) become one line starting at the first', () => {
		const events = [
			event(19, 'Doors open', 'FreeTime'),
			event(20, 'TikTok Dance-Off', 'Game'),
			event(21, 'Tekken Tournament', 'Tournament'),
			event(22, 'Secret Santa exchange', 'GiftExchange')
		];

		const moments = lineupMomentsFrom(events);

		expect(moments.map((m) => m.title)).toEqual(['Doors open', '2 party games', 'Secret Santa exchange']);
		expect(moments[1].at).toBe(events[1].startsAt);
		expect(moments[1].detail).toBe('TikTok Dance-Off and Tekken Tournament');
	});

	it('a single game keeps its own title', () => {
		const moments = lineupMomentsFrom([event(20, 'Truth or Dare', 'Game')]);

		expect(moments).toHaveLength(1);
		expect(moments[0].title).toBe('Truth or Dare');
		expect(moments[0].detail).toBeNull();
	});

	it('the mock program: three games in one line, the rest as they are', async () => {
		const events = await new InMemoryEventService({
			party: new InMemoryPartyService(),
			participants: new InMemoryParticipantService(),
			now: () => 0
		}).getEvents();

		const moments = lineupMomentsFrom(events);

		expect(moments.map((m) => m.title)).toEqual([
			'Doors open',
			'Welcome toast',
			'Potluck dinner',
			'3 party games',
			'Secret Santa exchange',
			'Midnight toast and group photo'
		]);
		expect(moments[3].detail).toBe('TikTok Dance-Off, Truth or Dare and Tekken Tournament');
	});
});
describe('santaNudgeFor', () => {
	it('a waiting swap request comes first while the names are drawn', () => {
		expect(santaNudgeFor('Before', 'Drawn', false, partySeed, true).headline).toBe('Someone wants to swap matches.');
		expect(santaNudgeFor('After', 'Revealed', false, partySeed, true).headline).toBe('The gifts are out.');
	});

	it('before the draw it names the draw date from the party details', () => {
		const nudge = santaNudgeFor('Before', 'NotDrawn', false, partySeed);

		expect(nudge.headline).toBe('Names get drawn on Dec 9.');
		expect(nudge.isHighlighted).toBe(true);
	});

	it.each([
		[true, "See who you're buying for, and add something to your own wishlist."],
		[false, "Press and hold the city to see who you're buying for."]
	])(
		'before the party a drawn match is ready (empty wishlist: %s)',
		(hasEmptyWishlist, expectedBody) => {
			const nudge = santaNudgeFor('Before', 'Drawn', hasEmptyWishlist, partySeed);

			expect(nudge.headline).toBe("See who you're buying for.");
			expect(nudge.body).toBe(expectedBody);
			expect(nudge.isHighlighted).toBe(true);
		}
	);

	it('during the party it points at the exchange and stays quiet', () => {
		const nudge = santaNudgeFor('Live', 'Drawn', false, partySeed);

		expect(nudge.headline).toBe('Gifts swap at 10:45\u00a0PM.');
		expect(nudge.isHighlighted).toBe(false);
	});

	it.each(['NotDrawn', 'Drawn'] as SecretSantaState[])(
		'after the party it never says the match is ready (%s)',
		(state) => {
			const nudge = santaNudgeFor('After', state, false, partySeed);

			expect(nudge.headline).not.toContain('ready');
			expect(nudge.headline).toBe("That's a wrap on the gifts.");
			expect(nudge.isHighlighted).toBe(false);
		}
	);

	it.each(['Before', 'Live', 'After'] as PartyPhase[])(
		'once revealed it always points at the circle (%s)',
		(phase) => {
			const nudge = santaNudgeFor(phase, 'Revealed', false, partySeed);

			expect(nudge.headline).toBe('The gifts are out.');
			expect(nudge.isHighlighted).toBe(false);
		}
	);
});
