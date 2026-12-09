import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { GameResult } from './gameResult.ts';

/**
 * Every recorded podium, by event slug, for the leaderboard and the TV. Recording one is the Host's job on the event
 * itself (see `EventService.recordResults` and the bracket).
 */
export interface GameResultService {
	/** When the newest result was recorded (zero before the first read). */
	readonly lastUpdatedAt: Instant;
	getResults(): Promise<readonly GameResult[]>;
	getResult(gameSlug: string): Promise<GameResult | null>;
	/** Called when results may have changed. Returns a function that stops listening. */
	onResultsChanged(listener: () => void): () => void;
}
