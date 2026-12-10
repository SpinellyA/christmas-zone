export interface Venue {
	readonly name: string;
	readonly address: string;
	readonly hostContact: string;
	/** A map link to the house itself, once the Host has added it. */
	readonly houseMapUrl: string | null;
}

/** Where the Plaza Housing jeep usually stops (Street View), next to Busay Birthing Center. */
export const JEEP_STOP_URL =
	"https://www.google.com/maps/place/Angel's+Burger/@10.3477431,123.8916848,186a,75y,347.57h,88.79t/data=!3m7!1e1!3m5!1srGjUpdHG2VJZmwPLvv-95w!2e0!6shttps:%2F%2Fstreetviewpixels-pa.clients6.google.com%2Fv1%2Fthumbnail%3Fcb_client%3Dmaps_sv.tactile%26w%3D900%26h%3D600%26pitch%3D1.2119352822561638%26panoid%3DrGjUpdHG2VJZmwPLvv-95w%26yaw%3D347.5652668510762!7i16384!8i8192!4m6!3m5!1s0x33a998ce768a5f47:0x4d46e777fee76baa!8m2!3d10.347663!4d123.8918987!16s%2Fg%2F11f402wyjq";

/** The part of the venue the public pages show. The house's own map link is for signed-in friends. */
export type VenueBasics = Pick<Venue, 'name' | 'address'>;

/** A Google Maps search link for the venue's address. */
export function mapsUrlOf(venue: VenueBasics): string {
	return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.address)}`;
}
