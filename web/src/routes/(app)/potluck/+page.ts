import { eventService, participantService } from '#lib/app/services.ts';
import { peopleBySlug } from '#lib/features/participants/peopleBySlug.ts';
import type { PageLoad } from './$types';

/** The cooks and the dinner time. The seats and the tab change as people claim, so the page loads those itself. */
export const load: PageLoad = async () => {
	const [everyone, events] = await Promise.all([participantService.getAll(), eventService.getEvents()]);
	return {
		people: peopleBySlug(everyone),
		dinnerAt: events.find((event) => event.type === 'Meal')?.startsAt ?? null
	};
};
