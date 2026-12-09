import { describe, expect, it } from 'vitest';
import { partyNightAt } from '#lib/features/party/partyNight.ts';
import { participantFromDto } from '#lib/features/participants/httpParticipantService.ts';
import { participantDtoOf } from '#lib/features/participants/participantDtoOf.ts';
import { participantSeed } from '#lib/features/participants/participantSeed.ts';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import { HttpGameResultService, type GameResultsDto } from './httpGameResultService.ts';
import { HttpLeaderboardService, type LeaderboardEntryDto } from './httpLeaderboardService.ts';

const resultsDto: GameResultsDto = {
	lastUpdatedAt: '2026-12-26T13:47:00+00:00',
	results: [
		{
			gameSlug: 'snowball-toss',
			placements: [
				{ place: 1, participantSlugs: ['sam'], teamName: null },
				{ place: 2, participantSlugs: ['toni'], teamName: null }
			]
		},
		{
			gameSlug: 'frozen-charades',
			placements: [
				{ place: 1, participantSlugs: ['andi', 'drew', 'mika', 'tala'], teamName: 'Team Icicle' }
			]
		}
	]
};

const samDto = participantDtoOf(participantSeed.find((person) => person.slug === 'sam')!);
const leaderboardDto: LeaderboardEntryDto[] = [
	{ participant: samDto, rank: 1, points: 9, gamesWon: 1 }
];

const apiClient = () =>
	new ApiClient(
		'http://localhost:5300',
		fakeFetch({ '/api/game-results': resultsDto, '/api/leaderboard': leaderboardDto })
	);

describe('HttpGameResultService', () => {
	it('reads results, leaving teamName off solo places, and remembers when they were last updated', async () => {
		const service = new HttpGameResultService(apiClient());

		const results = await service.getResults();

		expect(results[0].placements[0]).toEqual({ place: 1, participantSlugs: ['sam'] });
		expect(results[1].placements[0].teamName).toBe('Team Icicle');
		expect(service.lastUpdatedAt).toBe(partyNightAt(21, 47));
	});

	it('finds one game result, or null', async () => {
		const service = new HttpGameResultService(apiClient());

		expect((await service.getResult('snowball-toss'))?.placements).toHaveLength(2);
		expect(await service.getResult('wrap-battle')).toBeNull();
	});

});

describe('HttpLeaderboardService', () => {
	it('shows the server-calculated board and refreshes "last updated" alongside', async () => {
		const results = new HttpGameResultService(apiClient());
		const service = new HttpLeaderboardService(apiClient(), results);

		const board = await service.getLeaderboard();

		expect(board).toEqual([
			{ participant: participantFromDto(samDto, apiClient()), rank: 1, points: 9, gamesWon: 1 }
		]);
		expect(results.lastUpdatedAt).toBe(partyNightAt(21, 47));
	});
});
