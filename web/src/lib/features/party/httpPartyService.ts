import { EventSource } from '#lib/shared/events/eventSource.ts';
import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import { instantFromIso } from '#lib/shared/http/instantFromIso.ts';
import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { PartyDetails } from './partyDetails.ts';
import type { PartyService } from './partyService.ts';

/** `PartyDetails` as the API sends it: the same fields, with times as ISO text. */
export interface PartyDetailsDto {
	readonly name: string;
	readonly shortName: string;
	readonly tagline: string;
	readonly startsAt: string;
	readonly endsAt: string;
	readonly isDateConfirmed: boolean;
	readonly secretSantaDrawOn: string;
	readonly wishlistLocksOn: string;
	readonly giftsDueAt: string;
	readonly exchangeAt: string;
	readonly awardsRevealAt: string;
	readonly giftBudget: string;
	readonly secretSantaRules: readonly string[];
}

export function partyDetailsFromDto(dto: PartyDetailsDto): PartyDetails {
	return {
		...dto,
		startsAt: instantFromIso(dto.startsAt),
		endsAt: instantFromIso(dto.endsAt),
		secretSantaDrawOn: instantFromIso(dto.secretSantaDrawOn),
		wishlistLocksOn: instantFromIso(dto.wishlistLocksOn),
		giftsDueAt: instantFromIso(dto.giftsDueAt),
		exchangeAt: instantFromIso(dto.exchangeAt),
		awardsRevealAt: instantFromIso(dto.awardsRevealAt)
	};
}

/**
 * The party details on the API: `GET /api/party`, and the Host's `PUT /api/admin/party/dates`.
 * Live `PartyChanged` (the dates or the draw date moved) calls `receiveRemoteChange`.
 */
export class HttpPartyService implements PartyService {
	readonly #api: ApiClient;
	readonly #changed = new EventSource();

	constructor(api: ApiClient) {
		this.#api = api;
	}

	async getDetails(): Promise<PartyDetails> {
		return partyDetailsFromDto(await this.#api.getJson<PartyDetailsDto>('/api/party'));
	}

	async setDates(startsAt: Instant, endsAt: Instant): Promise<PartyDetails> {
		const dto = await this.#api.sendJson<PartyDetailsDto>('PUT', '/api/admin/party/dates', {
			startsAt: new Date(startsAt).toISOString(),
			endsAt: new Date(endsAt).toISOString()
		});
		this.#changed.raise();
		return partyDetailsFromDto(dto);
	}

	async setGiftBudget(giftBudget: string): Promise<PartyDetails> {
		const dto = await this.#api.sendJson<PartyDetailsDto>('PUT', '/api/admin/party/gift-budget', {
			giftBudget
		});
		this.#changed.raise();
		return partyDetailsFromDto(dto);
	}

	receiveRemoteChange(): void {
		this.#changed.raise();
	}

	onChanged(listener: () => void): () => void {
		return this.#changed.listen(listener);
	}
}
