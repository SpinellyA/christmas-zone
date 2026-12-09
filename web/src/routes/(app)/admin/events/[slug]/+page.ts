import { eventService, participantService } from '#lib/app/services.ts';
import { hasJoined } from '#lib/features/participants/participant.ts';
import type { PageLoad } from './$types';

/** One event to edit, and the joined (hosts, teams, podiums and bracket players come from them). */
export const load: PageLoad = async ({ params }) => {
	const [event, everyone] = await Promise.all([
		eventService.getEvent(params.slug),
		participantService.getAll()
	]);
	return { slug: params.slug, event, people: everyone.filter(hasJoined) };
};
