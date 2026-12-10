import type { Venue } from './venue.ts';
import type { VenueService } from './venueService.ts';
import { venueSeed } from './venueSeed.ts';

export class InMemoryVenueService implements VenueService {
	#venue: Venue = venueSeed;

	async getVenue() {
		return this.#venue;
	}

	async getBasics() {
		return { name: this.#venue.name, address: this.#venue.address };
	}

	async setHouseMapUrl(houseMapUrl: string | null) {
		this.#venue = { ...this.#venue, houseMapUrl };
	}
}
