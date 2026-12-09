import {
	eventService,
	infoService,
	participantService,
	partyService,
	venueService
} from '#lib/app/services.ts';
import type { PageLoad } from './$types';

/**
 * Everything the landing page shows. Runs at build time (prerender), so the HTML already has it all.
 * It's a public page, so it only reads what the API serves without sign-in (the program comes without podiums).
 */
export const load: PageLoad = async () => {
	const [party, venue, people, events, dressCode] = await Promise.all([
		partyService.getDetails(),
		venueService.getBasics(),
		participantService.getAll(),
		eventService.getEvents(),
		infoService.getDressCode()
	]);
	return { party, venue, people, events, dressCode };
};
