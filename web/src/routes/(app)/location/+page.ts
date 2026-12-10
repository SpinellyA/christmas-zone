import { venueService } from '#lib/app/services.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
	return { venue: await venueService.getVenue() };
};
