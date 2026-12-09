import type { PodiumPlace } from '#lib/features/leaderboard/gameResult.ts';
import { EventSource } from '#lib/shared/events/eventSource.ts';
import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import { instantFromIso } from '#lib/shared/http/instantFromIso.ts';
import type { Bracket } from './bracket.ts';
import type { EventFormat } from './eventFormat.ts';
import type { EventRequest } from './eventRequest.ts';
import type { EventScoring } from './eventScoring.ts';
import type { EventService } from './eventService.ts';
import type { EventType } from './eventType.ts';
import type { EventTeam, PartyEvent } from './partyEvent.ts';

interface PodiumPlaceDto {
	readonly place: number;
	readonly participantSlugs: readonly string[];
	readonly teamName: string | null;
}

/** An event as `GET /api/events` sends it: times as ISO text, results' places with `teamName: null`. */
export interface EventDto {
	readonly slug: string;
	readonly title: string;
	readonly type: EventType;
	readonly startsAt: string;
	readonly endsAt: string;
	readonly startOffsetMinutes: number;
	readonly durationMinutes: number;
	readonly where: string | null;
	readonly hostSlug: string | null;
	readonly agenda: string;
	readonly rules: readonly string[];
	readonly format: EventFormat;
	readonly teams: readonly EventTeam[];
	readonly scoring: EventScoring;
	readonly whatToBring: string | null;
	readonly sortOrder: number;
	readonly results: { readonly recordedAt: string; readonly placements: readonly PodiumPlaceDto[] } | null;
	readonly bracket: Bracket | null;
}

function placeFrom(dto: PodiumPlaceDto): PodiumPlace {
	return {
		place: dto.place,
		participantSlugs: dto.participantSlugs,
		...(dto.teamName ? { teamName: dto.teamName } : {})
	};
}

export function eventFromDto(dto: EventDto): PartyEvent {
	return {
		...dto,
		startsAt: instantFromIso(dto.startsAt),
		endsAt: instantFromIso(dto.endsAt),
		results: dto.results
			? {
					recordedAt: instantFromIso(dto.results.recordedAt),
					placements: dto.results.placements.map(placeFrom)
				}
			: null
	};
}

/** The body of a create or an update, times as ISO text. */
function bodyOf(request: EventRequest) {
	return { ...request, startsAt: new Date(request.startsAt).toISOString() };
}

const eventPath = (slug: string) => `/api/admin/events/${encodeURIComponent(slug)}`;

/**
 * The program on the API. Reading is public (`GET /api/events`; results and brackets only come back for a signed-in
 * friend or the TV). The Host's writes go to `/api/admin/events/...`. Live updates (`ProgramChanged`,
 * `ResultRecorded`, `PartyChanged`) call `receiveRemoteChange`, and open pages read the program again.
 */
export class HttpEventService implements EventService {
	readonly #api: ApiClient;
	readonly #changed = new EventSource();

	constructor(api: ApiClient) {
		this.#api = api;
	}

	async getEvents(): Promise<readonly PartyEvent[]> {
		return (await this.#api.getJson<EventDto[]>('/api/events')).map(eventFromDto);
	}

	async getEvent(slug: string): Promise<PartyEvent | null> {
		const dto = await this.#api.getJsonOrNull<EventDto>(`/api/events/${encodeURIComponent(slug)}`);
		return dto ? eventFromDto(dto) : null;
	}

	create(request: EventRequest): Promise<PartyEvent> {
		return this.#write('POST', '/api/admin/events', bodyOf(request));
	}

	update(slug: string, request: EventRequest): Promise<PartyEvent> {
		return this.#write('PUT', eventPath(slug), bodyOf(request));
	}

	async remove(slug: string): Promise<void> {
		await this.#api.sendJson('DELETE', eventPath(slug));
		this.#changed.raise();
	}

	async reorder(slugs: readonly string[]): Promise<readonly PartyEvent[]> {
		const dtos = await this.#api.sendJson<EventDto[]>('PUT', '/api/admin/events/order', { slugs });
		this.#changed.raise();
		return dtos.map(eventFromDto);
	}

	recordResults(slug: string, placements: readonly PodiumPlace[]): Promise<PartyEvent> {
		return this.#write('PUT', `${eventPath(slug)}/results`, {
			placements: placements.map((placement) => ({
				place: placement.place,
				participantSlugs: placement.participantSlugs,
				teamName: placement.teamName ?? null
			}))
		});
	}

	async clearResults(slug: string): Promise<void> {
		await this.#api.sendJson('DELETE', `${eventPath(slug)}/results`);
		this.#changed.raise();
	}

	setEntrants(slug: string, participantSlugs: readonly string[]): Promise<PartyEvent> {
		return this.#write('PUT', `${eventPath(slug)}/bracket/entrants`, { participantSlugs });
	}

	recordMatchWinner(slug: string, matchId: string, winnerSlug: string | null): Promise<PartyEvent> {
		return this.#write(
			'PUT',
			`${eventPath(slug)}/bracket/matches/${encodeURIComponent(matchId)}`,
			{ winnerSlug }
		);
	}

	/** Live updates: the program, a result or the party changed somewhere else. */
	receiveRemoteChange(): void {
		this.#changed.raise();
	}

	onChanged(listener: () => void): () => void {
		return this.#changed.listen(listener);
	}

	async #write(method: 'POST' | 'PUT', path: string, body: unknown): Promise<PartyEvent> {
		const dto = await this.#api.sendJson<EventDto>(method, path, body);
		this.#changed.raise();
		return eventFromDto(dto);
	}
}
