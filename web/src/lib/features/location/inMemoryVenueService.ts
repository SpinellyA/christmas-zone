import type { VenueService } from './venueService.ts';
import { venueSeed } from './venueSeed.ts';

export class InMemoryVenueService implements VenueService {
	async getVenue() {
		return venueSeed;
	}

	async getBasics() {
		return { name: venueSeed.name, address: venueSeed.address };
	}
}
