import { EventSource } from '#lib/shared/events/eventSource.ts';
import { newId } from '#lib/shared/ids/newId.ts';
import type { NewSongRequest } from './songRequest.ts';
import { createSongRequestSeed } from './songRequestSeed.ts';
import type { SongRequestService } from './songRequestService.ts';
import type { StoredSongRequest } from './storedSongRequest.ts';

export class InMemorySongRequestService implements SongRequestService {
	#requests: StoredSongRequest[] = createSongRequestSeed();
	readonly #queueChanged = new EventSource();

	async getQueue(viewerSlug: string) {
		return this.#requests
			.map((request) => ({
				id: request.id,
				title: request.title,
				artist: request.artist,
				requestedBySlug: request.isAnonymous ? null : request.authorSlug,
				hearts: request.voterSlugs.size,
				isHearted: request.voterSlugs.has(viewerSlug),
				isMine: request.authorSlug === viewerSlug,
				isPlayed: request.isPlayed
			}))
			.sort((a, b) => Number(a.isPlayed) - Number(b.isPlayed) || b.hearts - a.hearts);
	}

	async request(song: NewSongRequest, viewerSlug: string) {
		this.#requests.push({
			id: newId(),
			title: song.title.trim(),
			artist: song.artist.trim(),
			isAnonymous: song.isAnonymous,
			authorSlug: viewerSlug,
			voterSlugs: new Set([viewerSlug]),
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

	#replace(requestId: string, change: (request: StoredSongRequest) => StoredSongRequest) {
		this.#requests = this.#requests.map((request) =>
			request.id === requestId ? change(request) : request
		);
		this.#queueChanged.raise();
	}
}
