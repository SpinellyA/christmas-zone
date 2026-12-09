import { describe, expect, it } from 'vitest';
import {
	allMatches,
	bracketSizeFor,
	buildBracket,
	decidedMatchesAfter,
	MATCH_IS_BYE,
	MATCH_IS_WAITING,
	pathAfter,
	podiumOf,
	problemWithWinner,
	roundName,
	seedEntrants,
	seedLayout,
	WINNER_NOT_IN_MATCH,
	withWinner
} from './singleEliminationBracket.ts';

const six = ['dex', 'sam', 'mika', 'drew', 'tala', 'andi'];
const four = ['a', 'b', 'c', 'd'];
const matchOf = (bracket: ReturnType<typeof buildBracket>, id: string) =>
	allMatches(bracket).find((match) => match.id === id)!;

describe('seeding', () => {
	it('rounds the entrants up to a power of two', () => {
		expect([2, 3, 4, 5, 6, 8, 9].map(bracketSizeFor)).toEqual([2, 4, 4, 8, 8, 8, 16]);
	});

	it('lays the seeds out so the top seed meets the bottom one (1 v 8, 4 v 5, 2 v 7, 3 v 6)', () => {
		expect(seedLayout(4)).toEqual([1, 4, 2, 3]);
		expect(seedLayout(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);
	});

	it('shuffles the entrants with the dice it is given', () => {
		const alwaysFirst = () => 0;

		expect(seedEntrants(['a', 'b', 'c'], alwaysFirst)).toEqual(['b', 'c', 'a']);
		expect(seedEntrants(['a', 'b', 'c']).sort()).toEqual(['a', 'b', 'c']);
	});

	it('names the rounds like the API', () => {
		expect([1, 2, 3].map((round) => roundName(round, 3))).toEqual(['Quarter-finals', 'Semi-finals', 'Final']);
		expect(roundName(1, 4)).toBe('Round 1');
	});
});

describe('byes', () => {
	it('six players in a bracket of eight: the top two seeds get byes, which never meet', () => {
		const bracket = buildBracket(six, {});

		expect(bracket.size).toBe(8);
		expect(bracket.rounds.map((round) => round.name)).toEqual(['Quarter-finals', 'Semi-finals', 'Final']);
		expect(matchOf(bracket, 'r1m1')).toMatchObject({ playerASlug: 'dex', playerBSlug: null, status: 'Bye', winnerSlug: 'dex' });
		expect(matchOf(bracket, 'r1m3')).toMatchObject({ playerASlug: 'sam', playerBSlug: null, status: 'Bye', winnerSlug: 'sam' });
		expect(matchOf(bracket, 'r1m2')).toMatchObject({ playerASlug: 'drew', playerBSlug: 'tala', status: 'Ready' });
	});

	it('a bye moves its player on by itself; the next match waits for the other side', () => {
		const bracket = buildBracket(six, {});

		expect(matchOf(bracket, 'r2m1')).toMatchObject({ playerASlug: 'dex', playerBSlug: null, status: 'Waiting' });
	});

	it("a bye can't be played and a waiting match can't be decided", () => {
		const bracket = buildBracket(six, {});

		expect(problemWithWinner(bracket, 'r1m1', 'dex')).toBe(MATCH_IS_BYE);
		expect(problemWithWinner(bracket, 'r2m1', 'dex')).toBe(MATCH_IS_WAITING);
		expect(problemWithWinner(bracket, 'r1m2', 'sam')).toBe(WINNER_NOT_IN_MATCH);
		expect(problemWithWinner(bracket, 'r1m2', 'drew')).toBeNull();
	});
});

describe('advancement', () => {
	it('a winner moves on to the next round', () => {
		const winners = withWinner(six, {}, 'r1m2', 'drew');
		const bracket = buildBracket(six, winners);

		expect(matchOf(bracket, 'r1m2')).toMatchObject({ status: 'Decided', winnerSlug: 'drew' });
		expect(matchOf(bracket, 'r2m1')).toMatchObject({ playerASlug: 'dex', playerBSlug: 'drew', status: 'Ready' });
	});

	it('a winner goes up their path, match by match, to the final', () => {
		expect(pathAfter('r1m3', 3)).toEqual(['r2m2', 'r3m1']);
		expect(pathAfter('r3m1', 3)).toEqual([]);
	});
});

describe('undo and changing a winner clear the later matches on that path', () => {
	const played = () => {
		let winners = withWinner(four, {}, 'r1m1', 'a');
		winners = withWinner(four, winners, 'r1m2', 'b');
		winners = withWinner(four, winners, 'r2m1', 'a');
		return winners;
	};

	it('changing a semi-final winner clears the final', () => {
		const before = buildBracket(four, played());
		const winners = withWinner(four, played(), 'r1m1', 'd');

		expect(decidedMatchesAfter(before, 'r1m1').map((match) => match.id)).toEqual(['r2m1']);
		expect(winners).toEqual({ r1m1: 'd', r1m2: 'b' });
		expect(buildBracket(four, winners).championSlug).toBeNull();
	});

	it('undoing a match clears it and everything after it on that path, not the other side', () => {
		const winners = withWinner(four, played(), 'r1m2', null);

		expect(winners).toEqual({ r1m1: 'a' });
	});

	it('picking the same winner again keeps the later results', () => {
		expect(withWinner(four, played(), 'r1m1', 'a')).toEqual(played());
	});
});

describe('the podium', () => {
	it('champion 1st, finalist 2nd, both semi-final losers share 3rd', () => {
		let winners = withWinner(four, {}, 'r1m1', 'a');
		winners = withWinner(four, winners, 'r1m2', 'b');
		const beforeFinal = buildBracket(four, winners);
		winners = withWinner(four, winners, 'r2m1', 'b');
		const bracket = buildBracket(four, winners);

		expect(podiumOf(beforeFinal)).toBeNull();
		expect(bracket.championSlug).toBe('b');
		expect(podiumOf(bracket)).toEqual({ championSlug: 'b', runnerUpSlug: 'a', sharedThirdSlugs: ['d', 'c'] });
	});

	it('two players: no 3rd place', () => {
		const bracket = buildBracket(['x', 'y'], withWinner(['x', 'y'], {}, 'r1m1', 'y'));

		expect(podiumOf(bracket)).toEqual({ championSlug: 'y', runnerUpSlug: 'x', sharedThirdSlugs: [] });
	});

	it('a semi-final that was a bye has no loser for 3rd', () => {
		const three = ['a', 'b', 'c'];
		let winners = withWinner(three, {}, 'r1m2', 'b');
		winners = withWinner(three, winners, 'r2m1', 'a');

		expect(podiumOf(buildBracket(three, winners))).toEqual({
			championSlug: 'a',
			runnerUpSlug: 'b',
			sharedThirdSlugs: ['c']
		});
	});
});
