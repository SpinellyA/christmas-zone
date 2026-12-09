import type { Instant } from './partyTime.ts';
import type { TimeProvider } from './timeProvider.ts';

/** A time provider whose "now" a test sets and moves by hand. */
export class ManualTimeProvider implements TimeProvider {
	#now: Instant;

	constructor(start: Instant) {
		this.#now = start;
	}

	now(): Instant {
		return this.#now;
	}

	advance(by: number): void {
		this.#now += by;
	}
}
