export interface Venue {
	readonly name: string;
	readonly address: string;
	readonly hostContact: string;
	readonly arrival: string;
	readonly parking: string;
	readonly rideHailing: string;
	readonly commute: string;
	readonly goingHome: string;
	readonly needARide: string;
}

/** The part of the venue the public pages show. Gate, parking and ride details are for signed-in friends. */
export type VenueBasics = Pick<Venue, 'name' | 'address'>;

/** A Google Maps search link for the venue's address. */
export function mapsUrlOf(venue: VenueBasics): string {
	return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.address)}`;
}
