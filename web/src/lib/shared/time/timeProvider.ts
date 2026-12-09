import type { Instant } from './partyTime.ts';

/** Where "now" comes from. Tests pass a manual one; the app uses the system clock. */
export interface TimeProvider {
	now(): Instant;
}

export const systemTimeProvider: TimeProvider = {
	now: () => Date.now()
};
