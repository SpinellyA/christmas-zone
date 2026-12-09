import type { PartyPhase } from '#lib/features/party/partyPhase.ts';
import { weekday, type Instant } from '#lib/shared/time/partyTime.ts';

/** The big last line of the landing page. It changes with the night. */
export function closingLineFor(phase: PartyPhase, startsAt: Instant): string {
	switch (phase) {
		case 'Before':
			return `See you ${weekday(startsAt)} night.`;
		case 'Live':
			return "It's happening. Right now.";
		default:
			return 'Same time next year?';
	}
}
