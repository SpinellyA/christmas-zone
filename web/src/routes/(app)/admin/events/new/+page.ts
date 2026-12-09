import { participantService } from '#lib/app/services.ts';
import { hasJoined } from '#lib/features/participants/participant.ts';
import type { PageLoad } from './$types';

/** Who can host an event or be on its teams: the joined. */
export const load: PageLoad = async () => ({
	people: (await participantService.getAll()).filter(hasJoined)
});
