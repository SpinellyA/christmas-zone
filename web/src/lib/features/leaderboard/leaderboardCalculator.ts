import { hasJoined, type Participant } from '#lib/features/participants/participant.ts';
import type { GameResult } from './gameResult.ts';
import type { LeaderboardEntry } from './leaderboardEntry.ts';
import { pointsFor } from './scoringRule.ts';

/** Turns recorded game results into ranked points. Nothing on the leaderboard is typed in by hand. */
export function calculateLeaderboard(
	guestList: readonly Participant[],
	results: readonly GameResult[]
): LeaderboardEntry[] {
	// Only people who are officially in play; the invited aren't on the board yet.
	const participants = guestList.filter(hasJoined);
	const points = new Map(participants.map((p) => [p.slug, 0]));
	const wins = new Map(participants.map((p) => [p.slug, 0]));

	for (const placement of results.flatMap((result) => result.placements)) {
		const earned = pointsFor(placement.place);
		// Team games: every member gets the full points for the team's place.
		for (const slug of placement.participantSlugs.filter((s) => points.has(s))) {
			points.set(slug, points.get(slug)! + earned);
			if (placement.place === 1) {
				wins.set(slug, wins.get(slug)! + 1);
			}
		}
	}

	// Highest points first; equal points keep guest-list order (the sort is stable) so the list doesn't shuffle around.
	const ordered = [...participants].sort((a, b) => points.get(b.slug)! - points.get(a.slug)!);

	const entries: LeaderboardEntry[] = [];
	ordered.forEach((participant, index) => {
		const participantPoints = points.get(participant.slug)!;
		const previous = entries[index - 1];
		// Ties share a rank, and the next rank skips ahead (1, 2, 2, 4).
		const rank = previous && previous.points === participantPoints ? previous.rank : index + 1;
		entries.push({
			participant,
			rank,
			points: participantPoints,
			gamesWon: wins.get(participant.slug)!
		});
	});
	return entries;
}
