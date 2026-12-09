import {
	participantFromDto,
	type ParticipantDto
} from '#lib/features/participants/httpParticipantService.ts';
import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import type { GameResultService } from './gameResultService.ts';
import type { LeaderboardEntry } from './leaderboardEntry.ts';
import type { LeaderboardService } from './leaderboardService.ts';

/** A leaderboard row as the API sends it. */
export interface LeaderboardEntryDto {
	readonly participant: ParticipantDto;
	readonly rank: number;
	readonly points: number;
	readonly gamesWon: number;
}

/**
 * Reads the leaderboard from `GET /api/leaderboard`. The server works out points and ranks
 * (5/3/1, ties share a rank), so the browser just shows them.
 */
export class HttpLeaderboardService implements LeaderboardService {
	readonly #api: ApiClient;
	readonly #results: GameResultService;

	/** `results` is refreshed alongside, so its `lastUpdatedAt` ("Last updated ...") matches the board. */
	constructor(api: ApiClient, results: GameResultService) {
		this.#api = api;
		this.#results = results;
	}

	async getLeaderboard(): Promise<LeaderboardEntry[]> {
		const [entries] = await Promise.all([
			this.#api.getJson<LeaderboardEntryDto[]>('/api/leaderboard'),
			this.#results.getResults()
		]);
		return entries.map((entry) => ({
			...entry,
			participant: participantFromDto(entry.participant, this.#api)
		}));
	}
}
