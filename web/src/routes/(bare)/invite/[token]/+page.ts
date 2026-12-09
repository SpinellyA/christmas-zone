import { infoService, joinService, partyService, venueService } from '#lib/app/services.ts';
import { lookUpInvitation } from '#lib/features/join/invitationLookup.ts';
import type { PageLoad } from './$types';

// Invite links are secret, so they're never listed or prerendered: this page runs in the browser only.
export const prerender = false;
export const ssr = false;

/** Whose invite this is, plus the public party details the page shows under the code. */
export const load: PageLoad = async ({ params }) => {
	const [lookup, party, venue, dressCode] = await Promise.all([
		lookUpInvitation(joinService, params.token),
		partyService.getDetails(),
		venueService.getBasics(),
		infoService.getDressCode().catch(() => null)
	]);
	return { token: params.token, lookup, party, venue, dressCode };
};
