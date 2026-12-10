import type { FaqItem } from './faqItem.ts';
import type { InfoSection } from './infoSection.ts';
import type { InfoService } from './infoService.ts';

/** The topic whose headline the landing page shows (the API's `GetDressCodeEndpoint` looks for the same title). */
const DRESS_CODE_SECTION = 'Dress code';

/** The mock Info page. It starts empty, like the real one, until the Host writes it in Admin. */
export class InMemoryInfoService implements InfoService {
	#sections: readonly InfoSection[] = [];
	#faq: readonly FaqItem[] = [];

	async getSections() {
		return this.#sections;
	}

	async getFaq() {
		return this.#faq;
	}

	async getDressCode() {
		return this.#sections.find((section) => section.title === DRESS_CODE_SECTION)?.headline ?? null;
	}

	async save(sections: readonly InfoSection[], faq: readonly FaqItem[]) {
		this.#sections = sections;
		this.#faq = faq;
	}
}
