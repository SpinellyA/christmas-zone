import { describe, expect, it } from 'vitest';
import type { PodiumEvent } from './resultEntry.ts';
import { choicesFrom, emptyChoice, ordinalOf, placementFrom, podiumFrom } from './resultEntry.ts';

const solo: PodiumEvent = { format: 'Solo', teams: [] };
const pairs: PodiumEvent = { format: 'Pairs', teams: [] };
const teams: PodiumEvent = {
	format: 'Teams',
	teams: [
		{ name: 'Team Sleet', memberSlugs: ['bea', 'faye', 'pia', 'sky'] },
		{ name: 'Team Slush', memberSlugs: ['dana', 'dex', 'sam', 'toni'] }
	]
};
const pick = (primary: string, partner = '') => ({ primary, partner });

describe('the podium recorder', () => {
	it('a solo event takes one person per place', () => {
		const entry = podiumFrom(solo, [pick('sam'), pick('toni'), pick('bea')]);

		expect(entry.ok && entry.placements.map((p) => p.participantSlugs)).toEqual([['sam'], ['toni'], ['bea']]);
	});

	it('a team event gives every team member the place', () => {
		expect(placementFrom(teams, 1, pick('Team Sleet'))).toEqual({
			place: 1,
			participantSlugs: ['bea', 'faye', 'pia', 'sky'],
			teamName: 'Team Sleet'
		});
	});

	it('a pairs event needs both partners', () => {
		expect(placementFrom(pairs, 1, pick('bea'))).toBeNull();
		expect(placementFrom(pairs, 1, pick('bea', 'toni'))?.participantSlugs).toEqual(['bea', 'toni']);
	});

	it('asks for all three places', () => {
		expect(podiumFrom(solo, [pick('sam'), emptyChoice, pick('bea')])).toEqual({
			ok: false,
			problem: 'Fill in 1st, 2nd and 3rd before saving.'
		});
	});

	it('refuses the same person on the podium twice', () => {
		const entry = podiumFrom(pairs, [pick('bea', 'toni'), pick('sam', 'bea'), pick('dex', 'pia')]);

		expect(!entry.ok && entry.problem).toMatch(/twice/);
	});

	it('opens on the podium already saved', () => {
		expect(
			choicesFrom(pairs, [
				{ place: 1, participantSlugs: ['sam', 'toni'] },
				{ place: 2, participantSlugs: ['bea', 'pia'] }
			])
		).toEqual([pick('sam', 'toni'), pick('bea', 'pia'), emptyChoice]);
		expect(choicesFrom(teams, [{ place: 1, participantSlugs: [], teamName: 'Team Slush' }])[0]).toEqual(
			pick('Team Slush')
		);
	});

	it.each([
		[1, '1st'],
		[2, '2nd'],
		[3, '3rd']
	])('place %i is %s', (place, ordinal) => {
		expect(ordinalOf(place)).toBe(ordinal);
	});
});
