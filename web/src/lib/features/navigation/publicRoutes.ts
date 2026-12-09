/**
 * Pages anyone can open without signing in, so the landing page and the crew can be shared.
 * Everything else in the app (your Secret Santa match, wishlists, Admin, the night's details)
 * needs a sign-in (invite link or tag + code) first.
 *
 * @param path The path, with or without a leading slash, e.g. "", "/participants/sky" or "program?tab=games".
 */
export function isPublicRoute(path: string): boolean {
	const withoutQuery = path.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '');
	const segments = withoutQuery.length === 0 ? [] : withoutQuery.split('/');

	if (segments.length === 0) {
		return true; // the landing page
	}
	if (segments[0] !== 'participants') {
		return false;
	}
	return segments.length <= 2; // the guest list, or one player card
}
