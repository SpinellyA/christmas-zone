import type { Instant } from '#lib/shared/time/partyTime.ts';
import { partyLengthMinutes, startAtOffset, startsWithinParty } from './eventTime.ts';
import type { PartyEvent } from './partyEvent.ts';

/** Where one event lands if the party moves: everything keeps its place relative to the doors opening. */
export interface ShiftedEvent {
	readonly slug: string;
	readonly title: string;
	readonly from: Instant;
	readonly to: Instant;
	/** It would start after the new end: the API refuses the move (409) until it's moved earlier. */
	readonly startsAfterEnd: boolean;
}

/** The program as it would be with the party starting at `startsAt` and ending at `endsAt`. */
export function shiftedProgram(
	events: readonly PartyEvent[],
	startsAt: Instant,
	endsAt: Instant
): ShiftedEvent[] {
	const length = partyLengthMinutes(startsAt, endsAt);
	return events.map((event) => ({
		slug: event.slug,
		title: event.title,
		from: event.startsAt,
		to: startAtOffset(startsAt, event.startOffsetMinutes),
		startsAfterEnd: !startsWithinParty(event.startOffsetMinutes, length)
	}));
}
