import type { LeaderboardEntry } from './leaderboardEntry.ts';

export interface LeaderboardService {
	getLeaderboard(): Promise<LeaderboardEntry[]>;
}
