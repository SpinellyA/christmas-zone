import type { EventService } from '#lib/features/events/eventService.ts';
import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { GameResult } from './gameResult.ts';
import type { GameResultService } from './gameResultService.ts';

/**
 * The mock data's results, read off the program: every event with a recorded podium (typed in, or written by a
 * bracket), as the API's `GET /api/game-results` answers them. Changes to the program are changes to the results.
 */
export class EventGameResultService implements GameResultService {
	readonly #events: EventService;
	/** The newest recorded podium; zero until the first read. */
	lastUpdatedAt: Instant = 0;

	constructor(events: EventService) {
		this.#events = events;
	}

	async getResults(): Promise<GameResult[]> {
		const scored = (await this.#events.getEvents()).filter((event) => event.results !== null);
		this.lastUpdatedAt = Math.max(0, ...scored.map((event) => event.results!.recordedAt));
		return scored.map((event) => ({ gameSlug: event.slug, placements: event.results!.placements }));
	}

	async getResult(gameSlug: string): Promise<GameResult | null> {
		return (await this.getResults()).find((result) => result.gameSlug === gameSlug) ?? null;
	}

	onResultsChanged(listener: () => void): () => void {
		return this.#events.onChanged(listener);
	}
}
