import {
	participantService,
	eventService,
	partyService,
	venueService
} from '#lib/app/services.ts';
import type { PageLoad } from './$types';

// Party Mode is a live TV screen: it only makes sense in the browser.
export const prerender = false;
export const ssr = false;

/** The fixed parts of the night. The leaderboard and the news change, so the page loads those itself. */
export const load: PageLoad = async () => {
	const [party, events, people, venue] = await Promise.all([
		partyService.getDetails(),
		eventService.getEvents(),
		participantService.getAll(),
		venueService.getBasics()
	]);
	return { party, events, people, venue };
};
