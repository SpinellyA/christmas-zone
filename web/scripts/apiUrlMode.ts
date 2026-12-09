/**
 * The three ways `VITE_API_URL` can point the web app at its data:
 *
 * - `mock`: empty or unset. The in-memory demo data, as always.
 * - `same-origin`: exactly `/`. The API serves this site from its own address (the one Render service, see
 *   DEPLOY.md), so every call goes to the same origin: `/api/...`, `/hubs/party`. The production Docker image builds
 *   this way. No API is running while the image builds, so the public pages are prerendered as the neutral shell
 *   straight away (no people, never the demo friends); browsers then load the real data when a page opens, and the API
 *   adds each player card's link preview itself.
 * - `remote`: a full address, e.g. `http://localhost:5300`. The API runs somewhere else; a build first wakes it
 *   (scripts/wakeApi.ts) and prerenders the public pages from its data.
 */
export type ApiUrlMode = 'mock' | 'same-origin' | 'remote';

/** The `VITE_API_URL` value that means "the API is at this site's own address". */
export const SAME_ORIGIN_API_URL = '/';

export function apiUrlMode(apiUrl: string | null | undefined): ApiUrlMode {
	const trimmed = (apiUrl ?? '').trim();
	if (trimmed === '') {
		return 'mock';
	}
	return trimmed === SAME_ORIGIN_API_URL ? 'same-origin' : 'remote';
}
