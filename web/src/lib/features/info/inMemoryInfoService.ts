import type { InfoService } from './infoService.ts';
import { DRESS_CODE_SECTION, faqSeed, infoSectionsSeed } from './infoSeed.ts';

export class InMemoryInfoService implements InfoService {
	async getSections() {
		return infoSectionsSeed;
	}

	async getFaq() {
		return faqSeed;
	}

	async getDressCode() {
		return infoSectionsSeed.find((section) => section.title === DRESS_CODE_SECTION)?.headline ?? null;
	}
}
