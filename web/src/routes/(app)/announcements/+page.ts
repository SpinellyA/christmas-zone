import { participantService } from '#lib/app/services.ts';
import { peopleBySlug } from '#lib/features/participants/peopleBySlug.ts';
import type { PageLoad } from './$types';

/** The authors. The feed itself changes as news is posted, so the page loads that itself. */
export const load: PageLoad = async () => ({
	people: peopleBySlug(await participantService.getAll())
});
