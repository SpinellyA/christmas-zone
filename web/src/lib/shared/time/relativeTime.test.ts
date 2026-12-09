import { describe, expect, it } from 'vitest';
import { MINUTE } from './duration.ts';
import { at, time } from './partyTime.ts';
import { describeRelative } from './relativeTime.ts';

const now = at(2026, 12, 23, 22, 0);

describe('describeRelative', () => {
	it.each([
		[0, 'just now'],
		[5, '5 min ago'],
		[180, '3 h ago'],
		[1500, 'yesterday'],
		[4320, '3 days ago']
	])('%i minutes ago reads "%s"', (minutesAgo, expected) => {
		expect(describeRelative(now - minutesAgo * MINUTE, now)).toBe(expected);
	});

	it('old or future moments show the date', () => {
		expect(describeRelative(at(2026, 11, 25, 10, 0), now)).toBe('Nov 25, 10:00\u00a0AM');
		expect(describeRelative(at(2026, 12, 24, 0, 0), now)).toBe('Dec 24, 12:00\u00a0AM');
	});

	it('times are shown in Manila time whatever the input offset', () => {
		const utcMoment = Date.UTC(2026, 11, 23, 11, 0);
		expect(time(utcMoment)).toBe('7:00\u00a0PM');
	});
});
