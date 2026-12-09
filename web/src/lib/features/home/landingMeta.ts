import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
import { shortDate, time, weekday } from '#lib/shared/time/partyTime.ts';

/** The preview text under the shared landing page: the tagline plus the when and where. */
export function landingDescription(party: PartyDetails, venueName: string): string {
	return `${party.tagline} ${weekday(party.startsAt)}, ${shortDate(party.startsAt)} from ${time(party.startsAt)} at ${venueName}.`;
}
