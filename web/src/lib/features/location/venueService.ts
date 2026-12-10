import type { Venue, VenueBasics } from './venue.ts';

export interface VenueService {
	/** Everything, for the Location page (signed-in friends). */
	getVenue(): Promise<Venue>;
	/** Just the name and address, for the public pages and the TV. */
	getBasics(): Promise<VenueBasics>;
	/** Host only: the map link to the house; null removes it. */
	setHouseMapUrl(houseMapUrl: string | null): Promise<void>;
}
