import { eventService, participantService } from '#lib/app/services.ts';
import { peopleBySlug } from '#lib/features/participants/peopleBySlug.ts';
import type { PageLoad } from './$types';

/** The night's events (with their podiums) and the people in them. The page keeps both current as they change. */
export const load: PageLoad = async () => {
	const [events, everyone] = await Promise.all([
		eventService.getEvents(),
		participantService.getAll()
	]);
	return { events, people: peopleBySlug(everyone) };
};
