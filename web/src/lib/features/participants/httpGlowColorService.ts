import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import type { NormalizedGlowColor } from './glowColor.ts';
import type { GlowColorService } from './glowColorService.ts';

/**
 * Your colour on the API: `PUT /api/my/profile/color` with `{ color }`, always for the friend in the session token.
 * After it's saved, `onSaved` lets this browser's guest list read again straight away (other browsers hear the
 * live `GuestsChanged`).
 */
export class HttpGlowColorService implements GlowColorService {
	readonly #api: ApiClient;
	readonly #onSaved: () => void;

	constructor(api: ApiClient, onSaved: () => void = () => {}) {
		this.#api = api;
		this.#onSaved = onSaved;
	}

	async setMyColor(_participantSlug: string, color: string): Promise<NormalizedGlowColor> {
		const saved = await this.#api.sendJson<NormalizedGlowColor>('PUT', '/api/my/profile/color', { color });
		this.#onSaved();
		return { color: saved.color.toLowerCase(), wasBrightened: saved.wasBrightened };
	}
}
