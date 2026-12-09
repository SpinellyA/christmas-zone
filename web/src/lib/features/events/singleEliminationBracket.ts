import type { Bracket, BracketMatch, BracketRound } from './bracket.ts';

/**
 * A single-elimination bracket, worked out the way the API does it (`SingleEliminationBracket.cs`), so the mock data
 * behaves the same: from the entrants in seed order and the winners recorded by match id, nothing else.
 *
 * - The bracket is the entrants rounded up to a power of 2; the gaps are byes for the top seeds (1 v 8, 4 v 5,
 *   2 v 7, 3 v 6), so two byes never meet.
 * - A winner moves on; a bye moves on by itself.
 * - Changing or undoing a winner clears every later match on that path.
 * - Deciding the final gives the podium: champion 1st, finalist 2nd, both semi-final losers share 3rd.
 */

export const MINIMUM_ENTRANTS = 2;
export const MAXIMUM_ENTRANTS = 64;

export const NO_SUCH_MATCH = "There's no match with that id in this bracket.";
export const MATCH_IS_BYE = 'That match is a bye: the player goes through without playing.';
export const MATCH_IS_WAITING = 'That match is still waiting for its players.';
export const WINNER_NOT_IN_MATCH = 'The winner has to be one of the two players in that match.';

/** Recorded winners, by match id ("r1m2" → "mika"). */
export type BracketWinners = Readonly<Record<string, string>>;

/** The entrants rounded up to a power of 2 (at least 2). */
export function bracketSizeFor(entrantCount: number): number {
	let size = MINIMUM_ENTRANTS;
	while (size < entrantCount) {
		size *= 2;
	}
	return size;
}

/** Which seeds meet in round 1, top to bottom: 4 gives 1, 4, 2, 3; 8 gives 1, 8, 4, 5, 2, 7, 3, 6. */
export function seedLayout(size: number): number[] {
	let layout = [1];
	while (layout.length < size) {
		const next = layout.length * 2;
		layout = layout.flatMap((seed) => [seed, next + 1 - seed]);
	}
	return layout;
}

/** A random seed order (seed 1 first). Tests pass their own `random`. */
export function seedEntrants(slugs: readonly string[], random: () => number = Math.random): string[] {
	const order = [...slugs];
	for (let index = order.length - 1; index > 0; index--) {
		const swap = Math.floor(random() * (index + 1));
		[order[index], order[swap]] = [order[swap], order[index]];
	}
	return order;
}

export function matchId(round: number, position: number): string {
	return `r${round}m${position}`;
}

/** "Final", "Semi-finals", "Quarter-finals", or "Round 1" for the earlier ones. */
export function roundName(round: number, roundCount: number): string {
	switch (roundCount - round) {
		case 0:
			return 'Final';
		case 1:
			return 'Semi-finals';
		case 2:
			return 'Quarter-finals';
		default:
			return `Round ${round}`;
	}
}

/** The whole bracket. A stored winner who isn't one of the match's two players is ignored (the match is Ready again). */
export function buildBracket(seeded: readonly string[], winners: BracketWinners): Bracket {
	const size = bracketSizeFor(seeded.length);
	const roundCount = Math.log2(size);
	const layout = seedLayout(size);
	const entrantAt = (seed: number) => (seed <= seeded.length ? seeded[seed - 1] : null);

	const rounds: BracketRound[] = [];
	for (let round = 1; round <= roundCount; round++) {
		const previous = round === 1 ? null : rounds[rounds.length - 1].matches;
		const matches: BracketMatch[] = [];
		for (let position = 1; position <= size >> round; position++) {
			const [playerA, playerB] = previous
				? [previous[2 * (position - 1)].winnerSlug, previous[2 * position - 1].winnerSlug]
				: [entrantAt(layout[2 * (position - 1)]), entrantAt(layout[2 * position - 1])];
			matches.push(matchOf(round, position, playerA, playerB, previous === null, winners));
		}
		rounds.push({ round, name: roundName(round, roundCount), matches });
	}

	return {
		entrantSlugs: [...seeded],
		size,
		rounds,
		championSlug: rounds[rounds.length - 1].matches[0].winnerSlug
	};
}

function matchOf(
	round: number,
	position: number,
	playerASlug: string | null,
	playerBSlug: string | null,
	isFirstRound: boolean,
	winners: BracketWinners
): BracketMatch {
	const id = matchId(round, position);
	const base = { id, round, position, playerASlug, playerBSlug };
	// Only round 1 has byes (the seed layout puts each one against a real player).
	if (isFirstRound && (playerASlug === null || playerBSlug === null)) {
		return { ...base, winnerSlug: playerASlug ?? playerBSlug, status: 'Bye' };
	}
	if (playerASlug === null || playerBSlug === null) {
		return { ...base, winnerSlug: null, status: 'Waiting' };
	}
	const winner = winners[id];
	return winner === playerASlug || winner === playerBSlug
		? { ...base, winnerSlug: winner, status: 'Decided' }
		: { ...base, winnerSlug: null, status: 'Ready' };
}

export function allMatches(bracket: Bracket): BracketMatch[] {
	return bracket.rounds.flatMap((round) => round.matches);
}

/** What's wrong with recording this winner (or, with null, undoing the match); null when it's fine. */
export function problemWithWinner(
	bracket: Bracket,
	id: string,
	winnerSlug: string | null
): string | null {
	const match = allMatches(bracket).find((candidate) => candidate.id === id);
	if (!match) {
		return NO_SUCH_MATCH;
	}
	if (match.status === 'Bye') {
		return MATCH_IS_BYE;
	}
	if (match.status === 'Waiting') {
		return MATCH_IS_WAITING;
	}
	if (winnerSlug !== null && winnerSlug !== match.playerASlug && winnerSlug !== match.playerBSlug) {
		return WINNER_NOT_IN_MATCH;
	}
	return null;
}

/** The matches a winner of this one goes on to, up to the final: r1m3 → r2m2 → r3m1. */
export function pathAfter(id: string, roundCount: number): string[] {
	let { round, position } = parseMatchId(id);
	const path: string[] = [];
	while (round < roundCount) {
		round++;
		position = Math.floor((position + 1) / 2);
		path.push(matchId(round, position));
	}
	return path;
}

/**
 * The winners after recording (or, with null, undoing) one match. If that match's winner changes, every later match
 * on its path is cleared too. Check `problemWithWinner` first.
 */
export function withWinner(
	seeded: readonly string[],
	winners: BracketWinners,
	id: string,
	winnerSlug: string | null
): Record<string, string> {
	const before = buildBracket(seeded, winners);
	const next = decidedWinners(before);
	if ((next[id] ?? null) !== winnerSlug) {
		for (const later of pathAfter(id, before.rounds.length)) {
			delete next[later];
		}
	}
	if (winnerSlug === null) {
		delete next[id];
	} else {
		next[id] = winnerSlug;
	}
	return decidedWinners(buildBracket(seeded, next));
}

/**
 * The later matches that would lose their result if this match's winner changed or was undone: what the bracket
 * manager warns about before the Host taps.
 */
export function decidedMatchesAfter(bracket: Bracket, id: string): BracketMatch[] {
	const later = new Set(pathAfter(id, bracket.rounds.length));
	return allMatches(bracket).filter((match) => later.has(match.id) && match.status === 'Decided');
}

/** The podium a finished bracket earns, or null before the final is decided. */
export interface BracketPodium {
	readonly championSlug: string;
	readonly runnerUpSlug: string;
	/** Both semi-final losers share 3rd (no 3rd-place match). Empty for a 2-person bracket. */
	readonly sharedThirdSlugs: readonly string[];
}

export function podiumOf(bracket: Bracket): BracketPodium | null {
	const final = bracket.rounds[bracket.rounds.length - 1].matches[0];
	if (final.status !== 'Decided' || final.winnerSlug === null) {
		return null;
	}
	const loserOf = (match: BracketMatch) =>
		(match.winnerSlug === match.playerASlug ? match.playerBSlug : match.playerASlug)!;
	const semiFinalLosers =
		bracket.rounds.length < 2
			? []
			: bracket.rounds[bracket.rounds.length - 2].matches
					.filter((match) => match.status === 'Decided')
					.map(loserOf);
	return {
		championSlug: final.winnerSlug,
		runnerUpSlug: loserOf(final),
		sharedThirdSlugs: semiFinalLosers
	};
}

function decidedWinners(bracket: Bracket): Record<string, string> {
	const winners: Record<string, string> = {};
	for (const match of allMatches(bracket)) {
		if (match.status === 'Decided' && match.winnerSlug) {
			winners[match.id] = match.winnerSlug;
		}
	}
	return winners;
}

function parseMatchId(id: string): { round: number; position: number } {
	const [round, position] = id.replace(/^r/, '').split('m').map(Number);
	return { round, position };
}
