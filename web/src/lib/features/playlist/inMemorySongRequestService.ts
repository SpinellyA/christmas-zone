import { EventSource } from '#lib/shared/events/eventSource.ts';
import { newId } from '#lib/shared/ids/newId.ts';
import { votesFor, type SongRequest } from './songRequest.ts';
import { createSongRequestSeed } from './songRequestSeed.ts';
import type { SongRequestService } from './songRequestService.ts';

export class InMemorySongRequestService implements SongRequestService {
	#requests: SongRequest[] = createSongRequestSeed();
	readonly #queueChanged = new EventSource();

	async getQueue() {
		return [...this.#requests].sort(
			(a, b) => Number(a.isPlayed) - Number(b.isPlayed) || votesFor(b) - votesFor(a)
		);
	}

	async request(title: string, artist: string, requestedBySlug: string) {
		this.#requests.push({
			id: newId(),
			title: title.trim(),
			artist: artist.trim(),
			requestedBySlug,
			voterSlugs: new Set([requestedBySlug]),
			isPlayed: false
		});
		this.#queueChanged.raise();
	}

	async toggleVote(requestId: string, voterSlug: string) {
		this.#replace(requestId, (request) => {
			const voters = new Set(request.voterSlugs);
			if (voters.has(voterSlug)) {
				voters.delete(voterSlug);
			} else {
				voters.add(voterSlug);
			}
			return { ...request, voterSlugs: voters };
		});
	}

	async markPlayed(requestId: string) {
		this.#replace(requestId, (request) => ({ ...request, isPlayed: true }));
	}

	onQueueChanged(listener: () => void) {
		return this.#queueChanged.listen(listener);
	}

	#replace(requestId: string, change: (request: SongRequest) => SongRequest) {
		this.#requests = this.#requests.map((request) =>
			request.id === requestId ? change(request) : request
		);
		this.#queueChanged.raise();
	}
}
