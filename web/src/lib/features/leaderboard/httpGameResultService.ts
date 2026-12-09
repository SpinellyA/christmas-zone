import { EventSource } from '#lib/shared/events/eventSource.ts';
import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import { instantFromIso } from '#lib/shared/http/instantFromIso.ts';
import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { GameResult, PodiumPlace } from './gameResult.ts';
import type { GameResultService } from './gameResultService.ts';

/** A podium place as the API sends it. */
interface PodiumPlaceDto {
	readonly place: number;
	readonly participantSlugs: readonly string[];
	readonly teamName: string | null;
}

/** `GET /api/game-results`: every result, plus when the newest one was recorded. */
export interface GameResultsDto {
	readonly lastUpdatedAt: string | null;
	readonly results: readonly {
		readonly gameSlug: string;
		readonly placements: readonly PodiumPlaceDto[];
	}[];
}

function podiumPlaceFrom(dto: PodiumPlaceDto): PodiumPlace {
	// `teamName` is optional in the app, so leave it off rather than setting it to null.
	return {
		place: dto.place,
		participantSlugs: dto.participantSlugs,
		...(dto.teamName ? { teamName: dto.teamName } : {})
	};
}

/**
 * Game results on the API: `GET /api/game-results`, every event's podium by event slug. Recording happens on the
 * event (`EventService`); live `ResultRecorded` calls `receiveRemoteChange`.
 */
export class HttpGameResultService implements GameResultService {
	readonly #api: ApiClient;
	readonly #resultsChanged = new EventSource();
	/** Zero until the first `getResults()` answers. */
	lastUpdatedAt: Instant = 0;

	constructor(api: ApiClient) {
		this.#api = api;
	}

	async getResults(): Promise<GameResult[]> {
		const dto = await this.#api.getJson<GameResultsDto>('/api/game-results');
		if (dto.lastUpdatedAt) {
			this.lastUpdatedAt = Math.max(this.lastUpdatedAt, instantFromIso(dto.lastUpdatedAt));
		}
		return dto.results.map((result) => ({
			gameSlug: result.gameSlug,
			placements: result.placements.map(podiumPlaceFrom)
		}));
	}

	async getResult(gameSlug: string): Promise<GameResult | null> {
		const results = await this.getResults();
		return results.find((result) => result.gameSlug === gameSlug) ?? null;
	}

	/**
	 * Live updates: the Host recorded a result somewhere else. Listeners (the leaderboard, the program, the TV)
	 * read the results and the board again, which also refreshes `lastUpdatedAt`.
	 */
	receiveRemoteChange(): void {
		this.#resultsChanged.raise();
	}

	onResultsChanged(listener: () => void): () => void {
		return this.#resultsChanged.listen(listener);
	}
}
