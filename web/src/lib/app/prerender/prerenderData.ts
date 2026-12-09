/**
 * Where the public pages' data comes from when they're prerendered at build time.
 *
 * - `mock`: no `VITE_API_URL`, so the demo data, as always.
 * - `api`: the API answered the build's wake-up call (`scripts/wakeApi.ts`), so the real data.
 * - `shell`: the API is set but didn't answer in time (asleep, or still deploying), or the build is same-origin
 *   (`VITE_API_URL=/`: the production image, built before any API runs; vite.config.ts then reports "didn't answer"
 *   without asking). The pages are built with the party's fixed facts and **no people and no program**, never the
 *   demo people; each page reads the real guest list, program and dates from the API as soon as it opens in a browser.
 *
 * In the browser (not building) the answer is always `mock` or `api`.
 */
export type PrerenderData = 'mock' | 'api' | 'shell';

export function prerenderData(options: {
	readonly isBuilding: boolean;
	readonly apiUrl: string | null;
	readonly apiAnsweredAtBuild: boolean;
}): PrerenderData {
	if (options.apiUrl === null) {
		return 'mock';
	}
	return options.isBuilding && !options.apiAnsweredAtBuild ? 'shell' : 'api';
}
