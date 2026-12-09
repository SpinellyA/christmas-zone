import { partyNightAt } from '#lib/features/party/partyNight.ts';
import type { GameResult } from './gameResult.ts';

const teamIcicle = { name: 'Team Icicle', memberSlugs: ['andi', 'drew', 'mika', 'tala'] };
const teamSleet = { name: 'Team Sleet', memberSlugs: ['bea', 'faye', 'pia', 'sky'] };
const teamSlush = { name: 'Team Slush', memberSlugs: ['dana', 'dex', 'sam', 'toni'] };

/**
 * Four recorded podiums from the first prototype's games, kept as a fixture for the leaderboard maths tests
 * (solo, team and tied results). The app's own mock results come from the events (eventSeed.ts).
 */
export const gameResultsLastUpdatedAt = partyNightAt(21, 47);

export const gameResultSeed: readonly GameResult[] = [
	{
		gameSlug: 'ice-breaker-bingo',
		placements: [
			{ place: 1, participantSlugs: ['faye'] },
			{ place: 2, participantSlugs: ['sam'] },
			{ place: 3, participantSlugs: ['mika'] }
		]
	},
	{
		gameSlug: 'snowball-toss',
		placements: [
			{ place: 1, participantSlugs: ['sam'] },
			{ place: 2, participantSlugs: ['toni'] },
			{ place: 3, participantSlugs: ['bea'] }
		]
	},
	{
		gameSlug: 'frozen-charades',
		placements: [
			{ place: 1, participantSlugs: teamIcicle.memberSlugs, teamName: teamIcicle.name },
			{ place: 2, participantSlugs: teamSleet.memberSlugs, teamName: teamSleet.name },
			{ place: 3, participantSlugs: teamSlush.memberSlugs, teamName: teamSlush.name }
		]
	},
	{
		gameSlug: 'name-that-carol',
		placements: [
			{ place: 1, participantSlugs: ['pia'] },
			{ place: 2, participantSlugs: ['dex'] },
			{ place: 3, participantSlugs: ['andi'] }
		]
	}
];
