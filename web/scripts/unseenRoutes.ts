/**
 * SvelteKit fails the build when a prerendered route never got built. One route may rightly be missing: the player
 * cards (`/participants/[slug]`) when the guest list is empty, which is what the neutral shell (and a brand-new
 * party) has. The API serves the app shell for those cards (with each person's link preview). Any other unseen route
 * still fails the build.
 */
const MAY_BE_EMPTY = /\/participants\/\[slug\]$/;

export function failOnUnexpectedUnseenRoutes(details: {
	readonly routes: readonly string[];
	readonly message: string;
}): void {
	const unexpected = details.routes.filter((route) => !MAY_BE_EMPTY.test(route));
	if (unexpected.length > 0) {
		throw new Error(details.message);
	}
}
