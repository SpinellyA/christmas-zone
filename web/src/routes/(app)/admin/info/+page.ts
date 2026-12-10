import { infoService, venueService } from '#lib/app/services.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
	const [sections, faq, venue] = await Promise.all([
		infoService.getSections(),
		infoService.getFaq(),
		venueService.getVenue()
	]);
	return { sections, faq, venue };
};
