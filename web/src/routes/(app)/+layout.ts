import { redirect } from '@sveltejs/kit';
import { viewerSession } from '#lib/app/appState.svelte.ts';
import { partyService } from '#lib/app/services.ts';
import type { LayoutLoad } from './$types';

// Private pages run only in the browser, behind the sign-in session: nothing about them is in the built HTML.
// The adapter's SPA fallback page (200.html) serves these addresses.
export const prerender = false;
export const ssr = false;

/**
 * Every page in (app) is private, so signed-out visitors go to /join before any private data is asked for.
 * Otherwise: the party details, so the city along the bottom of every hub page can follow the countdown.
 */
export const load: LayoutLoad = async () => {
	await viewerSession.load();
	if (viewerSession.viewer === null) {
		redirect(307, '/join');
	}
	return { party: await partyService.getDetails() };
};
