import type { LeaderboardEntry } from './leaderboardEntry.ts';

/** Nobody has scored until at least one game result is in. */
export function hasAnyPoints(entries: readonly LeaderboardEntry[]): boolean {
	return entries.some((entry) => entry.points > 0);
}

/** The signpost under the Leaderboard title: who's in front, e.g. "Sam leads with 9 points". */
export function leaderLineFor(entries: readonly LeaderboardEntry[]): string {
	if (!hasAnyPoints(entries)) {
		return 'Nobody has scored yet';
	}
	const leaders = entries.filter((entry) => entry.rank === 1);
	if (leaders.length === 1) {
		const [leader] = leaders;
		return `${leader.participant.tag} leads with ${leader.points} points`;
	}
	return `${leaders.length} friends share the lead`;
}
