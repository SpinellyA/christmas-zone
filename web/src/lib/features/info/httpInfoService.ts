import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import type { FaqItem } from './faqItem.ts';
import type { InfoSection } from './infoSection.ts';
import type { InfoService } from './infoService.ts';

/**
 * Reads the Info page from `GET /api/info/sections` and `GET /api/info/faq` (signed-in friends),
 * and the landing page's dress code from `GET /api/info/dress-code` (public).
 */
export class HttpInfoService implements InfoService {
	readonly #api: ApiClient;

	constructor(api: ApiClient) {
		this.#api = api;
	}

	getSections(): Promise<readonly InfoSection[]> {
		return this.#api.getJson<InfoSection[]>('/api/info/sections');
	}

	getFaq(): Promise<readonly FaqItem[]> {
		return this.#api.getJson<FaqItem[]>('/api/info/faq');
	}

	async getDressCode(): Promise<string | null> {
		const dressCode = await this.#api.getJson<{ headline: string | null }>('/api/info/dress-code');
		return dressCode.headline;
	}

	async save(sections: readonly InfoSection[], faq: readonly FaqItem[]): Promise<void> {
		await this.#api.sendJson('PUT', '/api/admin/info', { sections, faq });
	}
}
