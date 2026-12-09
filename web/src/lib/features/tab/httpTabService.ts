import {
	participantFromDto,
	type ParticipantDto
} from '#lib/features/participants/httpParticipantService.ts';
import { EventSource } from '#lib/shared/events/eventSource.ts';
import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import type { PotLine, Tab, TabStatus } from './tab.ts';
import type { MyTabUpdate, TabService } from './tabService.ts';

/** The tab as `GET /api/tab` sends it: each member's person in the public shape. */
export interface TabDto {
	readonly total: number;
	readonly fairShare: number;
	readonly locked: boolean;
	readonly members: readonly {
		readonly participant: ParticipantDto;
		readonly share: number;
		readonly fronted: number;
		readonly net: number;
		readonly tankAmount: number | null;
		readonly tankActive: boolean;
		readonly status: TabStatus;
		readonly agreedNet: number | null;
		readonly agreementStale: boolean;
	}[];
	readonly potLines: readonly PotLine[];
}

/**
 * The Tab on the API (friends only). `PUT /api/tab/me` agrees and tanks as the signed-in friend; the Host's
 * `PUT /api/admin/tab/{slug}` marks paid and `PUT /api/admin/tab/lock` locks it. Live `TabChanged` calls
 * `receiveRemoteChange`.
 */
export class HttpTabService implements TabService {
	readonly #api: ApiClient;
	readonly #changed = new EventSource();

	constructor(api: ApiClient) {
		this.#api = api;
	}

	async getTab(): Promise<Tab> {
		return this.#tabFrom(await this.#api.getJson<TabDto>('/api/tab'));
	}

	/** `_actorSlug` is ignored: the API changes the signed-in friend's own line. */
	updateMine(update: MyTabUpdate, _actorSlug: string): Promise<Tab> {
		return this.#write('/api/tab/me', { agreed: update.agreed, tankAmount: update.tankAmount });
	}

	setPaid(slug: string, paid: boolean): Promise<Tab> {
		return this.#write(`/api/admin/tab/${encodeURIComponent(slug)}`, { paid });
	}

	setLocked(locked: boolean): Promise<Tab> {
		return this.#write('/api/admin/tab/lock', { locked });
	}

	receiveRemoteChange(): void {
		this.#changed.raise();
	}

	onChanged(listener: () => void): () => void {
		return this.#changed.listen(listener);
	}

	async #write(path: string, body: unknown): Promise<Tab> {
		const tab = this.#tabFrom(await this.#api.sendJson<TabDto>('PUT', path, body));
		this.#changed.raise();
		return tab;
	}

	#tabFrom(dto: TabDto): Tab {
		return {
			...dto,
			members: dto.members.map((member) => ({
				...member,
				participant: participantFromDto(member.participant, this.#api)
			}))
		};
	}
}
