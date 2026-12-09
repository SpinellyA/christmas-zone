/**
 * Remembers that the landing page's arrival has played in this page load, so coming back to the landing page
 * through the app's own links shows it settled instead of replaying it.
 * It lives in memory on purpose: a reload or a new tab is a fresh arrival. (A sessionStorage flag would also skip
 * reloads, but the prerendered page already holds the title unlit before any script runs, so it would have to
 * snap back on, a flicker worse than replaying a two-second sequence.)
 */
export class ArrivalMemory {
	#hasPlayed = false;

	get hasPlayed(): boolean {
		return this.#hasPlayed;
	}

	markPlayed(): void {
		this.#hasPlayed = true;
	}
}

/** The one memory for this page load. */
export const arrivalMemory = new ArrivalMemory();
