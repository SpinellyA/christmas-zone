import type { HouseLightState } from '#lib/features/city-lights/cityLitFraction.ts';
import type { VenueBasics } from '#lib/features/location/venue.ts';
import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
import { dayAndDate, time } from '#lib/shared/time/partyTime.ts';

/** The neighbourhood from the venue's address: "Plaza Housing, Busay, Cebu City" gives "Busay". */
export function venueArea(venue: VenueBasics): string {
	const parts = venue.address.split(',').map((part) => part.trim());
	return parts.length >= 2 ? parts[parts.length - 2] : venue.address;
}

/** The line under the name on the landing page: "Sat, Dec 26 · 7:00 PM · The TCZ House, Busay". */
export function heroDateLine(party: PartyDetails, venue: VenueBasics): string {
	return `${dayAndDate(party.startsAt)} · ${time(party.startsAt)} · ${venue.name}, ${venueArea(venue)}`;
}

/** The small line on the TCZ House's label: words, plus a time when there is one (set apart as a measurement). */
export interface HouseLabelDetail {
	readonly text: string;
	readonly time: string | null;
}

/** The small line on the TCZ House's label in the city view. */
export function houseLabelDetail(
	state: HouseLightState,
	party: PartyDetails,
	venue: VenueBasics
): HouseLabelDetail {
	if (state === 'blazing') {
		return { text: 'Live now', time: null };
	}
	if (state === 'embers') {
		return { text: 'Lights out. What a night.', time: null };
	}
	return { text: `${venueArea(venue)}, doors`, time: time(party.startsAt) };
}
