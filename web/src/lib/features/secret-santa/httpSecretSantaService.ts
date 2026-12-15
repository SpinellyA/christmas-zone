import { EventSource } from '#lib/shared/events/eventSource.ts';
import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import { instantFromIso } from '#lib/shared/http/instantFromIso.ts';
import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { SantaPairing } from './santaPairing.ts';
import type { SantaStatus } from './santaStatus.ts';
import type { SecretSantaService } from './secretSantaService.ts';
import type { SecretSantaState } from './secretSantaState.ts';

/** `GET /api/secret-santa/state` as the API sends it. */
export interface SantaStatusDto {
	readonly state: SecretSantaState;
	readonly drawAt: string;
	readonly drawBlockedReason: string | null;
	readonly wishlistsLocked: boolean;
}

function statusFrom(dto: SantaStatusDto): SantaStatus {
	return { ...dto, drawAt: instantFromIso(dto.drawAt) };
}

/**
 * Secret Santa on the API. Everyone can read the state and their own match (`GET /api/secret-santa/match`,
 * worked out from the session, never from a slug this browser sends). The whole ring only comes back once
 * revealed. The Host sets the draw date, draws now, and overrides the state; the server draws by itself on the date.
 */
export class HttpSecretSantaService implements SecretSantaService {
	readonly #api: ApiClient;
	readonly #stateChanged = new EventSource();

	constructor(api: ApiClient) {
		this.#api = api;
	}

	async getStatus(): Promise<SantaStatus> {
		return statusFrom(await this.#api.getJson<SantaStatusDto>('/api/secret-santa/state'));
	}

	async getState(): Promise<SecretSantaState> {
		return (await this.getStatus()).state;
	}

	async setState(state: SecretSantaState): Promise<void> {
		await this.#api.sendJson<SantaStatusDto>('PUT', '/api/admin/secret-santa/state', { state });
		this.#stateChanged.raise();
	}

	async draw(): Promise<void> {
		await this.#api.sendJson<SantaStatusDto>('POST', '/api/admin/secret-santa/draw');
		this.#stateChanged.raise();
	}

	async setDrawDate(drawAt: Instant): Promise<SantaStatus> {
		const dto = await this.#api.sendJson<SantaStatusDto>('PUT', '/api/admin/secret-santa/draw-date', {
			drawAt: new Date(drawAt).toISOString()
		});
		this.#stateChanged.raise();
		return statusFrom(dto);
	}

	/** `_giverSlug` is ignored: the API only ever answers with the signed-in friend's own match. */
	async getReceiverSlug(_giverSlug: string): Promise<string | null> {
		const match = await this.#api.getJsonOrNull<{ receiverSlug: string }>(
			'/api/secret-santa/match'
		);
		return match?.receiverSlug ?? null;
	}

	/** Empty until the Host reveals the circle (the API answers 404 before that). */
	async getPairings(): Promise<readonly SantaPairing[]> {
		return (await this.#api.getJsonOrNull<SantaPairing[]>('/api/secret-santa/ring')) ?? [];
	}

	async getMatchesAsHost(): Promise<readonly SantaPairing[]> {
		return this.#api.getJson<SantaPairing[]>('/api/admin/secret-santa/matches');
	}

	/**
	 * Live updates: the draw ran (by the Host, or by the server on its date), the state or the date changed. The
	 * message carries nothing, so listeners read the state (and this friend's own match) again from the API.
	 */
	receiveRemoteChange(): void {
		this.#stateChanged.raise();
	}

	onStateChanged(listener: () => void): () => void {
		return this.#stateChanged.listen(listener);
	}
}
