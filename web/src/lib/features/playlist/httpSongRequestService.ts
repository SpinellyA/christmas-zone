import { EventSource } from '#lib/shared/events/eventSource.ts';
import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import type { SongRequest } from './songRequest.ts';
import type { SongRequestService } from './songRequestService.ts';

/** A song request as the API sends it: the voters as a list. */
export interface SongRequestDto extends Omit<SongRequest, 'voterSlugs'> {
	readonly voterSlugs: readonly string[];
}

function songRequestFrom(dto: SongRequestDto): SongRequest {
	return { ...dto, voterSlugs: new Set(dto.voterSlugs) };
}

/**
 * Song requests on the API. Requests and hearts are always the signed-in friend's own (one heart per person per
 * song); marking a song played is for the Host (others get a 403).
 */
export class HttpSongRequestService implements SongRequestService {
	readonly #api: ApiClient;
	readonly #queueChanged = new EventSource();

	constructor(api: ApiClient) {
		this.#api = api;
	}

	/** Already sorted by the API: unplayed first, most hearts first. */
	async getQueue(): Promise<readonly SongRequest[]> {
		const dtos = await this.#api.getJson<SongRequestDto[]>('/api/songs');
		return dtos.map(songRequestFrom);
	}

	/** `_requestedBySlug` is ignored: the API records whoever is signed in, and gives the song their heart. */
	async request(title: string, artist: string, _requestedBySlug: string): Promise<void> {
		await this.#api.sendJson('POST', '/api/songs', { title: title.trim(), artist: artist.trim() });
	}

	/** Looks at the song as the server has it now, then adds the heart or takes it back. */
	async toggleVote(requestId: string, voterSlug: string): Promise<void> {
		const song = (await this.getQueue()).find((request) => request.id === requestId);
		const path = `/api/songs/${encodeURIComponent(requestId)}/vote`;
		await this.#api.sendJson(song?.voterSlugs.has(voterSlug) ? 'DELETE' : 'PUT', path);
	}

	async markPlayed(requestId: string): Promise<void> {
		await this.#api.sendJson('POST', `/api/songs/${encodeURIComponent(requestId)}/played`);
	}

	/**
	 * Live updates: the queue changed (someone else's request or heart, or the Host marked a song played). The page reads it
	 * again. Your own changes here don't raise this: the page reloads after them anyway, and live updates echo them.
	 */
	receiveRemoteChange(): void {
		this.#queueChanged.raise();
	}

	onQueueChanged(listener: () => void): () => void {
		return this.#queueChanged.listen(listener);
	}
}
