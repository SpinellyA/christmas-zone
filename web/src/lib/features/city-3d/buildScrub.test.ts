import { describe, expect, it } from 'vitest';
import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
import { DAY, HOUR } from '#lib/shared/time/duration.ts';
import {
	instantAtScrub,
	readScrub,
	scrubAtInstant,
	SCRUB_AFTER,
	SCRUB_MAX,
	SCRUB_MIN,
	SCRUB_NIGHT,
	SPRING_BACK_SECONDS,
	springBackValue
} from './buildScrub.ts';

// Sat, Dec 26, 2026, 7 PM to 3 AM in Manila.
const party = {
	startsAt: Date.UTC(2026, 11, 26, 11, 0),
	endsAt: Date.UTC(2026, 11, 26, 19, 0)
} as PartyDetails;

describe('the scrubber track', () => {
	it('runs from a month out, through the night, to the morning after', () => {
		expect(instantAtScrub(SCRUB_MIN, party)).toBe(party.startsAt - 30 * DAY);
		expect(instantAtScrub(SCRUB_NIGHT, party)).toBe(party.startsAt);
		expect(instantAtScrub(SCRUB_AFTER, party)).toBe(party.endsAt);
		expect(instantAtScrub(SCRUB_MAX, party)).toBe(party.endsAt + 6 * HOUR);
	});

	it('steps a day at a time through the month', () => {
		expect(instantAtScrub(SCRUB_NIGHT - 12, party)).toBe(party.startsAt - 12 * DAY);
	});

	it('finds any moment back on the track, and holds at the ends', () => {
		for (const value of [0, 7.5, 18, SCRUB_NIGHT, 33.3, SCRUB_AFTER, 42]) {
			expect(scrubAtInstant(instantAtScrub(value, party), party)).toBeCloseTo(value, 6);
		}
		expect(scrubAtInstant(party.startsAt - 90 * DAY, party)).toBe(SCRUB_MIN);
		expect(scrubAtInstant(party.endsAt + 10 * DAY, party)).toBe(SCRUB_MAX);
	});

	it('only ever moves forward in time along the track', () => {
		const instants = Array.from({ length: SCRUB_MAX + 1 }, (_, value) => instantAtScrub(value, party));

		expect(instants).toEqual([...instants].sort((a, b) => a - b));
	});
});

describe('readScrub', () => {
	it('says how many days to go, with the date', () => {
		expect(readScrub(SCRUB_NIGHT - 12, party)).toEqual({
			stamp: 'Dec 14',
			count: 12,
			words: 'days to go',
			spoken: '12 days before the party, Dec 14'
		});
		expect(readScrub(SCRUB_NIGHT - 1, party).spoken).toBe('1 day before the party, Dec 25');
	});

	it('names the night and the morning after, with the time', () => {
		expect(readScrub(SCRUB_NIGHT, party).spoken).toBe('Doors open, 7:00 PM');
		expect(readScrub(SCRUB_NIGHT + 5, party).words).toBe("The party's on");
		expect(readScrub(SCRUB_AFTER, party).spoken).toBe("The party's over, 3:00 AM");
		expect(readScrub(SCRUB_MAX, party).spoken).toBe('The morning after, 9:00 AM');
	});
});

describe('springBackValue', () => {
	it('starts where it was let go and lands exactly on now', () => {
		expect(springBackValue(5, 20, 0)).toBe(5);
		expect(springBackValue(5, 20, SPRING_BACK_SECONDS)).toBe(20);
		expect(springBackValue(5, 20, 99)).toBe(20);
	});

	it('moves quickly at first, then eases in, without overshooting', () => {
		const path = [0.05, 0.1, 0.2, 0.4, 0.6].map((seconds) => springBackValue(40, 10, seconds));

		expect(path).toEqual([...path].sort((a, b) => b - a));
		expect(path.every((value) => value >= 10 && value <= 40)).toBe(true);
		expect(path[1]).toBeLessThan(25);
	});
});
