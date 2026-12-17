import { EventSource } from '#lib/shared/events/eventSource.ts';
import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import type { ActivityIdea, NewActivityIdea } from './activityIdea.ts';
import type { ActivityIdeaService } from './activityIdeaService.ts';

const IDEAS = '/api/activity-ideas';
const ideaPath = (ideaId: string) => `${IDEAS}/${encodeURIComponent(ideaId)}`;

/** The activity pool on the API (friends only). Live `ActivityIdeasChanged` calls `receiveRemoteChange`. */
export class HttpActivityIdeaService implements ActivityIdeaService {
	readonly #api: ApiClient;
	readonly #poolChanged = new EventSource();

	constructor(api: ApiClient) {
		this.#api = api;
	}

	getPool(_viewerSlug: string): Promise<readonly ActivityIdea[]> {
		return this.#api.getJson<ActivityIdea[]>(IDEAS);
	}

	suggest(idea: NewActivityIdea, _viewerSlug: string): Promise<void> {
		return this.#write('POST', IDEAS, {
			title: idea.title.trim(),
			kind: idea.kind,
			details: idea.details.trim(),
			isAnonymous: idea.isAnonymous
		});
	}

	setHeart(ideaId: string, isHearted: boolean, _viewerSlug: string): Promise<void> {
		return this.#write(isHearted ? 'PUT' : 'DELETE', `${ideaPath(ideaId)}/vote`);
	}

	remove(ideaId: string): Promise<void> {
		return this.#write('DELETE', ideaPath(ideaId));
	}

	receiveRemoteChange(): void {
		this.#poolChanged.raise();
	}

	onPoolChanged(listener: () => void): () => void {
		return this.#poolChanged.listen(listener);
	}

	async #write(method: 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<void> {
		await this.#api.sendJson(method, path, body);
		this.#poolChanged.raise();
	}
}
