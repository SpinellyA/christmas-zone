import { participantService } from '#lib/app/services.ts';
import { peopleBySlug } from '#lib/features/participants/peopleBySlug.ts';
import type { PageLoad } from './$types';

/** Who fronted what. The tab itself changes all the time, so the page loads it. */
export const load: PageLoad = async () => ({
	people: peopleBySlug(await participantService.getAll())
});
