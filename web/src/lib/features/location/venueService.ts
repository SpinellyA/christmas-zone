import type { Venue, VenueBasics } from './venue.ts';

export interface VenueService {
	/** Everything, for the Location page (signed-in friends). */
	getVenue(): Promise<Venue>;
	/** Just the name and address, for the public pages and the TV. */
	getBasics(): Promise<VenueBasics>;
}
