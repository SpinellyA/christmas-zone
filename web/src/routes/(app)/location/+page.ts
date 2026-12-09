import { partyService, venueService } from '#lib/app/services.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
	const [venue, party] = await Promise.all([venueService.getVenue(), partyService.getDetails()]);
	return { venue, party };
};
