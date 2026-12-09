/** SvelteKit's id for the Party Mode route, `src/routes/(bare)/party`. */
export const PARTY_MODE_ROUTE_ID = '/(bare)/party';

/**
 * True on the TV view. The TV has its own way of showing news (the Breaking takeover and the
 * announcement panel), so phone-style toasts stay off it.
 *
 * @param routeId SvelteKit's `page.route.id`, or null when no route matched (the not-found page).
 */
export function isPartyModeRoute(routeId: string | null): boolean {
	return routeId === PARTY_MODE_ROUTE_ID;
}
