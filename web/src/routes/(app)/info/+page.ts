import { infoService } from '#lib/app/services.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
	const [sections, faq] = await Promise.all([infoService.getSections(), infoService.getFaq()]);
	return { sections, faq };
};
