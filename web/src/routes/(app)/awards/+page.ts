import { awardService, participantService, partyService } from '#lib/app/services.ts';
import { peopleBySlug } from '#lib/features/participants/peopleBySlug.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
	const [party, awards, everyone] = await Promise.all([
		partyService.getDetails(),
		awardService.getAwards(),
		participantService.getAll()
	]);
	return { party, awards, people: peopleBySlug(everyone) };
};
