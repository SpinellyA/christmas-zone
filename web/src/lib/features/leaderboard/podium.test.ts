import { describe, expect, it } from 'vitest';
import { participantSeed } from '#lib/features/participants/participantSeed.ts';
import { peopleBySlug } from '#lib/features/participants/peopleBySlug.ts';
import { gameResultSeed } from './gameResultSeed.ts';
import { calculateLeaderboard } from './leaderboardCalculator.ts';
import { hasAnyPoints, leaderLineFor } from './leaderLine.ts';
import { gamePodium, leaderboardPodium, medalFor, placementName, pointsText } from './podium.ts';

const midPartyBoard = calculateLeaderboard(participantSeed, gameResultSeed);
const people = peopleBySlug(participantSeed);
const resultOf = (slug: string) => gameResultSeed.find((result) => result.gameSlug === slug)!;

describe('leaderboardPodium', () => {
	it('draws 2nd, 1st, 3rd from left to right', () => {
		const steps = leaderboardPodium(midPartyBoard, null);

		expect(steps.map((step) => step.slot)).toEqual(['second', 'top', 'third']);
		expect(steps[1].name).toBe('SamDice');
	});

	it('a tie for 2nd gives two silvers, with the step heights still 2nd and 3rd', () => {
		const steps = leaderboardPodium(midPartyBoard, null);

		expect(steps.map((step) => step.medal)).toEqual(['silver', 'gold', 'silver']);
		expect(steps.map((step) => step.rank)).toEqual([2, 1, 2]);
	});

	it("marks the viewer's own step", () => {
		const steps = leaderboardPodium(midPartyBoard, 'faye');

		expect(steps.filter((step) => step.isYours).map((step) => step.name)).toEqual(['FayeFlash']);
	});

	it('copes with fewer than three people', () => {
		expect(leaderboardPodium(midPartyBoard.slice(0, 1), null).map((s) => s.slot)).toEqual(['top']);
	});

	it.each([
		[1, 'gold'],
		[2, 'silver'],
		[3, 'bronze'],
		[4, 'bronze']
	])('rank %i gets %s', (rank, medal) => {
		expect(medalFor(rank)).toBe(medal);
	});
});

describe('gamePodium', () => {
	it('team games name the team and list every member', () => {
		const steps = gamePodium(resultOf('frozen-charades').placements, people, 'mika');
		const winners = steps.find((step) => step.rank === 1)!;

		expect(winners.name).toBe('Team Icicle');
		expect(winners.people).toHaveLength(4);
		expect(winners.isYours).toBe(true);
		expect(winners.href).toBeNull();
		expect(winners.pointsLabel).toBe('+5 pts');
	});

	it('solo games link each step to the player card', () => {
		const steps = gamePodium(resultOf('snowball-toss').placements, people, null);

		expect(steps.map((step) => step.name)).toEqual(['ToniTinsel', 'SamDice', 'BeaGlow']);
		expect(steps[1].href).toBe('/participants/sam');
	});

	it('pairs read as "Bea & Toni"', () => {
		const name = placementName({ place: 1, participantSlugs: ['bea', 'toni'] }, people);

		expect(name).toBe('BeaGlow & ToniTinsel');
	});
});

describe('pointsText', () => {
	it.each([
		[9, false, '9 pts'],
		[1, false, '1 pt'],
		[1, true, '+1 pt'],
		[5, true, '+5 pts'],
		[0, false, '0 pts']
	])('%i (signed %s) reads "%s"', (points, signed, text) => {
		expect(pointsText(points, signed)).toBe(text);
	});
});

describe('leaderLineFor', () => {
	it('names a single leader and their points', () => {
		expect(leaderLineFor(midPartyBoard)).toBe('SamDice leads with 9 points');
	});

	it('counts a shared lead', () => {
		const board = calculateLeaderboard(participantSeed, [
			{
				gameSlug: 'snowball-toss',
				placements: [{ place: 1, participantSlugs: ['sam', 'toni'] }]
			}
		]);

		expect(leaderLineFor(board)).toBe('2 friends share the lead');
	});

	it('before any result, nobody has scored', () => {
		const board = calculateLeaderboard(participantSeed, []);

		expect(hasAnyPoints(board)).toBe(false);
		expect(leaderLineFor(board)).toBe('Nobody has scored yet');
	});
});
