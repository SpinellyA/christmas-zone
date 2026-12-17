import { participantService } from '#lib/app/services.ts';
import { peopleBySlug } from '#lib/features/participants/peopleBySlug.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async () => ({
	people: peopleBySlug(await participantService.getAll())
});
