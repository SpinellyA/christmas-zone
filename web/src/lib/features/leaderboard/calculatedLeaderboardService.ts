import type { ParticipantService } from '#lib/features/participants/participantService.ts';
import type { GameResultService } from './gameResultService.ts';
import { calculateLeaderboard } from './leaderboardCalculator.ts';
import type { LeaderboardService } from './leaderboardService.ts';

/** Works the leaderboard out from the guest list and the recorded results, every time it's asked. */
export class CalculatedLeaderboardService implements LeaderboardService {
	readonly #participants: ParticipantService;
	readonly #results: GameResultService;

	constructor(participants: ParticipantService, results: GameResultService) {
		this.#participants = participants;
		this.#results = results;
	}

	async getLeaderboard() {
		const everyone = await this.#participants.getAll();
		const recorded = await this.#results.getResults();
		return calculateLeaderboard(everyone, recorded);
	}
}
