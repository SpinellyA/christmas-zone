import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import type { Venue, VenueBasics } from './venue.ts';
import type { VenueService } from './venueService.ts';

/**
 * Reads the venue from the API: `GET /api/venue` (signed-in friends) and `GET /api/venue/basics` (public).
 * The JSON already has the right shapes.
 */
export class HttpVenueService implements VenueService {
	readonly #api: ApiClient;

	constructor(api: ApiClient) {
		this.#api = api;
	}

	getVenue(): Promise<Venue> {
		return this.#api.getJson<Venue>('/api/venue');
	}

	getBasics(): Promise<VenueBasics> {
		return this.#api.getJson<VenueBasics>('/api/venue/basics');
	}

	async setHouseMapUrl(houseMapUrl: string | null): Promise<void> {
		await this.#api.sendJson('PUT', '/api/admin/venue/house-map-url', { houseMapUrl });
	}
}
