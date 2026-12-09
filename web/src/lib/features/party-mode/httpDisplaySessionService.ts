import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import { instantFromIso } from '#lib/shared/http/instantFromIso.ts';
import type { StoredSession } from '#lib/shared/http/sessionTokenStore.ts';
import type { DisplaySessionService } from './displaySessionService.ts';

/** `POST /api/admin/display-session`. */
export interface DisplaySessionDto {
	readonly accessToken: string;
	readonly expiresAt: string;
}

/** Asks the API (as the Host) for the TV's session token. `ViewerSession.handOverToPartyScreen` then keeps it. */
export class HttpDisplaySessionService implements DisplaySessionService {
	readonly #api: ApiClient;

	constructor(api: ApiClient) {
		this.#api = api;
	}

	async create(): Promise<StoredSession> {
		const dto = await this.#api.sendJson<DisplaySessionDto>('POST', '/api/admin/display-session');
		return {
			accessToken: dto.accessToken,
			expiresAt: instantFromIso(dto.expiresAt),
			kind: 'display'
		};
	}
}
