import { participantService, partyService } from '#lib/app/services.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
	const [people, party] = await Promise.all([
		participantService.getAll(),
		partyService.getDetails()
	]);
	return { people, party };
};
