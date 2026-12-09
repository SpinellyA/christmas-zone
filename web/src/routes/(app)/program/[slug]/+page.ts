import { eventService, participantService } from '#lib/app/services.ts';
import { peopleBySlug } from '#lib/features/participants/peopleBySlug.ts';
import type { PageLoad } from './$types';

/** One event. An unknown slug gives `event: null`, and the page says so instead of a bare 404. */
export const load: PageLoad = async ({ params }) => {
	const [event, everyone] = await Promise.all([
		eventService.getEvent(params.slug),
		participantService.getAll()
	]);
	return { slug: params.slug, event, people: peopleBySlug(everyone) };
};
