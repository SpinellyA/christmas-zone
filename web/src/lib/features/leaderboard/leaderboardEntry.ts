import type { Participant } from '#lib/features/participants/participant.ts';

export interface LeaderboardEntry {
	readonly participant: Participant;
	/** Shared on ties: 1, 2, 2, 4. */
	readonly rank: number;
	readonly points: number;
	/** Number of 1st places, including team wins. */
	readonly gamesWon: number;
}
