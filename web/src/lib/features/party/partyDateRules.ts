import { DAY } from '#lib/shared/time/duration.ts';
import type { Instant } from '#lib/shared/time/partyTime.ts';

export const ENDS_BEFORE_START = 'The party has to end after it starts.';
export const TOO_LONG = 'Keep the party under 24 hours.';

/** The party has to end after it starts and last at most a day (`PartyDateRules.cs`). Null when it's fine. */
export function partyDatesProblem(startsAt: Instant, endsAt: Instant): string | null {
	if (endsAt <= startsAt) {
		return ENDS_BEFORE_START;
	}
	return endsAt - startsAt > DAY ? TOO_LONG : null;
}

/** "<Title>" would start after the party ends: the API's 409 when shortening the party strands an event. */
export function strandedEventMessage(title: string): string {
	return `"${title}" would start after the party ends. Move it earlier first.`;
}
