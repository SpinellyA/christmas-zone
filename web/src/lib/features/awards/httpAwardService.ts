import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import type { Award } from './award.ts';
import type { AwardService } from './awardService.ts';

/** `GET /api/awards`: while sealed, each award has only its name. */
export interface AwardsDto {
	readonly isSealed: boolean;
	readonly revealAt: string;
	readonly awards: readonly {
		readonly name: string;
		readonly description: string | null;
		readonly winnerSlug: string | null;
	}[];
}

/** Reads the awards from the API, which keeps the winners back until the reveal time by its own clock. */
export class HttpAwardService implements AwardService {
	readonly #api: ApiClient;

	constructor(api: ApiClient) {
		this.#api = api;
	}

	async getAwards(): Promise<readonly Award[]> {
		const dto = await this.#api.getJson<AwardsDto>('/api/awards');
		return dto.awards.map((award) => ({
			name: award.name,
			...(award.description !== null ? { description: award.description } : {}),
			...(award.winnerSlug !== null ? { winnerSlug: award.winnerSlug } : {})
		}));
	}
}
