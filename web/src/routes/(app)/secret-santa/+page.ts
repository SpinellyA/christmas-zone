import { participantService, partyService } from '#lib/app/services.ts';
import { peopleBySlug } from '#lib/features/participants/peopleBySlug.ts';
import type { PageLoad } from './$types';

/** The fixed parts. The draw state and your match change, so the page loads those itself. */
export const load: PageLoad = async () => {
	const [party, everyone] = await Promise.all([
		partyService.getDetails(),
		participantService.getAll()
	]);
	return { party, people: peopleBySlug(everyone) };
};
