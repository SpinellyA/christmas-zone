// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}

	interface ImportMetaEnv {
		/**
		 * The TheChristmasZone API, e.g. "http://localhost:5300", or "/" when the API serves this site (same origin).
		 * Unset means in-memory mock data.
		 */
		readonly VITE_API_URL?: string;
	}

	/**
	 * Set by vite.config.ts: true when the API answered the build's wake-up call (or there was nothing to wake).
	 * False means the public pages are prerendered from the neutral shell (see src/lib/app/prerender/): the API
	 * didn't answer, or the build is same-origin (`VITE_API_URL=/`), where no API runs during the build.
	 */
	const __TCZ_API_ANSWERED_AT_BUILD__: boolean;
}

export {};
