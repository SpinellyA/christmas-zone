import { describe, expect, it } from 'vitest';
import { InMemoryEventService } from '#lib/features/events/inMemoryEventService.ts';
import { InMemoryPartyService } from '#lib/features/party/inMemoryPartyService.ts';
import { InMemoryParticipantService } from '#lib/features/participants/inMemoryParticipantService.ts';
import { hasJoined } from '#lib/features/participants/participant.ts';
import { participantSeed } from '#lib/features/participants/participantSeed.ts';
import { at } from '#lib/shared/time/partyTime.ts';
import { CalculatedLeaderboardService } from './calculatedLeaderboardService.ts';
import type { GameResult } from './gameResult.ts';
import { gameResultSeed } from './gameResultSeed.ts';
import { EventGameResultService } from './eventGameResultService.ts';
import { calculateLeaderboard } from './leaderboardCalculator.ts';
import type { LeaderboardEntry } from './leaderboardEntry.ts';
import { pointsFor } from './scoringRule.ts';

const everyone = participantSeed;
const entryOf = (board: LeaderboardEntry[], slug: string) =>
	board.find((e) => e.participant.slug === slug)!;

describe('calculateLeaderboard', () => {
	it('seed results produce the leaderboard from the vision document', () => {
		const board = calculateLeaderboard(everyone, gameResultSeed);

		expect(board.map((e) => [e.rank, e.participant.slug, e.points])).toEqual([
			[1, 'sam', 9],
			[2, 'faye', 8],
			[2, 'pia', 8],
			[4, 'andi', 6],
			[4, 'mika', 6],
			[6, 'drew', 5],
			[6, 'tala', 5],
			[8, 'bea', 4],
			[8, 'toni', 4],
			[8, 'dex', 4],
			[11, 'sky', 3],
			[12, 'dana', 1]
		]);
	});

	it('ties share a rank and the next rank skips', () => {
		const results: GameResult[] = [
			{
				gameSlug: 'game-a',
				placements: [
					{ place: 1, participantSlugs: ['andi'] },
					{ place: 2, participantSlugs: ['bea'] },
					{ place: 3, participantSlugs: ['dana'] }
				]
			},
			{
				gameSlug: 'game-b',
				placements: [
					{ place: 1, participantSlugs: ['bea'] },
					{ place: 2, participantSlugs: ['andi'] },
					{ place: 3, participantSlugs: ['drew'] }
				]
			}
		];

		const board = calculateLeaderboard(everyone, results);

		// Andi and Bea both have 8 points.
		expect(entryOf(board, 'andi').rank).toBe(1);
		expect(entryOf(board, 'bea').rank).toBe(1);
		expect(entryOf(board, 'dana').rank).toBe(3);
		expect(entryOf(board, 'drew').rank).toBe(3);
		expect(entryOf(board, 'faye').rank).toBe(5);
	});

	it('team placement gives every member the full points', () => {
		const results: GameResult[] = [
			{
				gameSlug: 'charades',
				placements: [
					{ place: 1, participantSlugs: ['andi', 'drew', 'mika', 'tala'], teamName: 'Team Icicle' }
				]
			}
		];

		const board = calculateLeaderboard(everyone, results);

		for (const slug of ['andi', 'drew', 'mika', 'tala']) {
			expect(entryOf(board, slug).points).toBe(5);
			expect(entryOf(board, slug).gamesWon).toBe(1);
		}
		expect(entryOf(board, 'bea').points).toBe(0);
	});

	it('games won counts first places only', () => {
		const board = calculateLeaderboard(everyone, gameResultSeed);

		expect(entryOf(board, 'sam').gamesWon).toBe(1);
		expect(entryOf(board, 'dex').gamesWon).toBe(0);
	});

	it('with no results everyone is tied first on zero', () => {
		const board = calculateLeaderboard(everyone, []);

		expect(board.every((entry) => entry.rank === 1 && entry.points === 0)).toBe(true);
		expect(board).toHaveLength(everyone.filter(hasJoined).length);
	});

	it('only people who have joined are on the board; the invited are not', () => {
		const board = calculateLeaderboard(everyone, []);

		expect(board.map((entry) => entry.participant.slug)).not.toContain('kai');
		expect(board).toHaveLength(12);
	});

	it('unknown participants in results are ignored', () => {
		const results: GameResult[] = [
			{
				gameSlug: 'game',
				placements: [
					{ place: 1, participantSlugs: ['ghost'] },
					{ place: 2, participantSlugs: ['sam'] }
				]
			}
		];

		const board = calculateLeaderboard(everyone, results);

		expect(entryOf(board, 'sam').points).toBe(3);
		expect(board.some((entry) => entry.participant.slug === 'ghost')).toBe(false);
	});
});

describe('CalculatedLeaderboardService (the mock data: results come from the events)', () => {
	function mockProgram() {
		const participants = new InMemoryParticipantService();
		const party = new InMemoryPartyService();
		let now = at(2026, 12, 26, 22, 10);
		const events = new InMemoryEventService({ party, participants, now: () => now });
		const results = new EventGameResultService(events);
		return {
			events,
			results,
			board: new CalculatedLeaderboardService(participants, results),
			setNow: (value: number) => (now = value)
		};
	}

	it('starts from the seeded podium (the TikTok Dance-Off) and nothing else', async () => {
		const { board, results } = mockProgram();

		const entries = await board.getLeaderboard();

		expect(entryOf(entries, 'sam').points).toBe(5);
		expect(entryOf(entries, 'pia').points).toBe(3);
		expect(entryOf(entries, 'sky').points).toBe(1);
		expect(results.lastUpdatedAt).toBeGreaterThan(0);
	});

	it('recording a podium on an event changes the leaderboard and tells its listeners', async () => {
		const { events, board, results } = mockProgram();
		const truth = await events.getEvent('truth-or-dare');
		await events.update('truth-or-dare', {
			...truth!,
			startsAt: truth!.startsAt,
			hostSlug: null,
			where: truth!.where,
			whatToBring: null,
			scoring: 'Podium',
			format: 'Solo'
		});
		let changed = false;
		results.onResultsChanged(() => (changed = true));

		await events.recordResults('truth-or-dare', [
			{ place: 1, participantSlugs: ['dana'] },
			{ place: 2, participantSlugs: ['bea'] },
			{ place: 3, participantSlugs: ['dex'] }
		]);
		const entries = await board.getLeaderboard();

		expect(changed).toBe(true);
		expect(entryOf(entries, 'dana').points).toBe(5);
		expect(entryOf(entries, 'bea').points).toBe(3 + 3);
		expect(results.lastUpdatedAt).toBe(at(2026, 12, 26, 22, 10));
	});

	it('recording the same event again replaces its podium', async () => {
		const { events, results } = mockProgram();

		await events.recordResults('tiktok-dance-off', [
			{ place: 1, participantSlugs: ['dex', 'drew'] },
			{ place: 2, participantSlugs: ['sam', 'toni'] },
			{ place: 3, participantSlugs: ['bea', 'pia'] }
		]);
		const tiktok = (await results.getResults()).filter((r) => r.gameSlug === 'tiktok-dance-off');

		expect(tiktok).toHaveLength(1);
		expect(tiktok[0].placements[0].participantSlugs).toEqual(['dex', 'drew']);
	});
});
describe('pointsFor', () => {
	it.each([
		[1, 5],
		[2, 3],
		[3, 1],
		[4, 0],
		[0, 0]
	])('place %i earns %i points (5/3/1)', (place, expected) => {
		expect(pointsFor(place)).toBe(expected);
	});
});
