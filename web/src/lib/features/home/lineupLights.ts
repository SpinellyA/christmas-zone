import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { LineupMoment } from './lineupMoments.ts';

/** How a line of the running order is lit: done (on, steady), now (sodium), or still to come (off). */
export type LineupLight = 'done' | 'now' | 'upcoming';

/**
 * Lights up the running order as the night goes: everything before now is on, the current moment is sodium,
 * the rest wait in the dark. After the party ends, every line is done.
 */
export function lineupLightsAt(
	moments: readonly LineupMoment[],
	now: Instant,
	partyEndsAt: Instant
): LineupLight[] {
	return moments.map((moment, index) => {
		if (now >= partyEndsAt) {
			return 'done';
		}
		if (now < moment.at) {
			return 'upcoming';
		}
		const next = moments[index + 1];
		return next && now >= next.at ? 'done' : 'now';
	});
}
