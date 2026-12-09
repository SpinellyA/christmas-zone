/** Where a bracket match is: waiting for its players, ready to play, decided, or a bye (one player goes through). */
export type BracketMatchStatus = 'Waiting' | 'Ready' | 'Decided' | 'Bye';

/** One match of a single-elimination bracket, as the API sends it. */
export interface BracketMatch {
	/** "r1m2": round 1, match 2. */
	readonly id: string;
	readonly round: number;
	readonly position: number;
	readonly playerASlug: string | null;
	readonly playerBSlug: string | null;
	/** The winner; for a bye, the player who goes through. */
	readonly winnerSlug: string | null;
	readonly status: BracketMatchStatus;
}

export interface BracketRound {
	readonly round: number;
	/** "Final", "Semi-finals", "Quarter-finals" or "Round N". */
	readonly name: string;
	readonly matches: readonly BracketMatch[];
}

export interface Bracket {
	/** In seed order, seed 1 first. */
	readonly entrantSlugs: readonly string[];
	/** The entrants rounded up to a power of 2. */
	readonly size: number;
	readonly rounds: readonly BracketRound[];
	readonly championSlug: string | null;
}
