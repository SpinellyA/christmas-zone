import type { PodiumPlace } from '#lib/features/leaderboard/gameResult.ts';
import type { EventRequest } from './eventRequest.ts';
import type { PartyEvent } from './partyEvent.ts';

/**
 * The night's program: every event, in running order, plus the Host's tools to edit it, record podiums and run
 * tournament brackets. Every write throws an `ApiProblem` with the API's own words when it's refused.
 */
export interface EventService {
	/** In running order (start, then the Host's order for the same minute). */
	getEvents(): Promise<readonly PartyEvent[]>;
	getEvent(slug: string): Promise<PartyEvent | null>;

	/** Host only. Fields the type doesn't use should be sent as its defaults (see `requestFromDraft`). */
	create(request: EventRequest): Promise<PartyEvent>;
	/** Host only. Replaces every field; the slug never changes. */
	update(slug: string, request: EventRequest): Promise<PartyEvent>;
	remove(slug: string): Promise<void>;
	/** Host only. Every slug once; the order only matters between events at the same minute. */
	reorder(slugs: readonly string[]): Promise<readonly PartyEvent[]>;

	/** Host only, Podium scoring: 1st, 2nd and 3rd. */
	recordResults(slug: string, placements: readonly PodiumPlace[]): Promise<PartyEvent>;
	clearResults(slug: string): Promise<void>;

	/** Host only, tournaments: a fresh random seeding; clears every winner and the podium. */
	setEntrants(slug: string, participantSlugs: readonly string[]): Promise<PartyEvent>;
	/** Host only: a match's winner, or null to undo it. Later matches on that path are cleared. */
	recordMatchWinner(slug: string, matchId: string, winnerSlug: string | null): Promise<PartyEvent>;

	/** Called when the program, a result or a bracket may have changed (or the party moved). */
	onChanged(listener: () => void): () => void;
}
