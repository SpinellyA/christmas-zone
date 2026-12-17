import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import type { SantaSwaps } from './santaSwaps.ts';
import type { SantaSwapService } from './santaSwapService.ts';

const SWAPS = '/api/secret-santa/swaps';
const swapPath = (requestId: string) => `${SWAPS}/${encodeURIComponent(requestId)}`;

/** Match swaps on the API, which knows who is asking from the session and checks every swap against the draw. */
export class HttpSantaSwapService implements SantaSwapService {
	readonly #api: ApiClient;
	readonly #onChanged: () => void;

	/** @param onChanged Tells this browser's Secret Santa pages to read again. */
	constructor(api: ApiClient, onChanged: () => void) {
		this.#api = api;
		this.#onChanged = onChanged;
	}

	getMine(_viewerSlug: string): Promise<SantaSwaps> {
		return this.#api.getJson<SantaSwaps>(SWAPS);
	}

	ask(_viewerSlug: string, recipientSlug: string): Promise<void> {
		return this.#write('POST', SWAPS, { recipientSlug });
	}

	accept(_viewerSlug: string, requestId: string): Promise<void> {
		return this.#write('POST', `${swapPath(requestId)}/accept`);
	}

	decline(_viewerSlug: string, requestId: string): Promise<void> {
		return this.#write('POST', `${swapPath(requestId)}/decline`);
	}

	cancel(_viewerSlug: string, requestId: string): Promise<void> {
		return this.#write('DELETE', swapPath(requestId));
	}

	async #write(method: 'POST' | 'DELETE', path: string, body?: unknown): Promise<void> {
		await this.#api.sendJson(method, path, body);
		this.#onChanged();
	}
}
