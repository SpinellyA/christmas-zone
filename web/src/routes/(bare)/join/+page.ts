import { areDemoToolsEnabled, participantService, partyService } from '#lib/app/services.ts';
import type { PageLoad } from './$types';

/** The party (for the city's lights), and on the mock data the guest list for the demo picker. */
export const load: PageLoad = async () => {
	const [people, party] = await Promise.all([
		areDemoToolsEnabled ? participantService.getAll() : [],
		partyService.getDetails()
	]);
	return { people, party };
};
