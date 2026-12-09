import { EventSource } from '#lib/shared/events/eventSource.ts';
import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import type { PotluckViewer } from './potluckRules.ts';
import type { PotluckSeat } from './potluckSeat.ts';
import type { NewSeat, PotluckService, SeatClaim } from './potluckService.ts';

const seatPath = (seatId: string) => `/api/potluck/seats/${encodeURIComponent(seatId)}`;

/**
 * The potluck table on the API (friends only): `GET /api/potluck`, and `/api/potluck/seats/...` to open, claim,
 * change, release and remove seats as the signed-in friend (the `viewer` arguments are for the mock data only).
 * Live `PotluckChanged` calls `receiveRemoteChange`.
 */
export class HttpPotluckService implements PotluckService {
	readonly #api: ApiClient;
	readonly #seatsChanged = new EventSource();

	constructor(api: ApiClient) {
		this.#api = api;
	}

	getSeats(): Promise<readonly PotluckSeat[]> {
		return this.#api.getJson<PotluckSeat[]>('/api/potluck');
	}

	openSeat(seat: NewSeat, _viewer: PotluckViewer): Promise<PotluckSeat> {
		return this.#write('POST', '/api/potluck/seats', {
			category: seat.category,
			label: seat.label,
			price: seat.price
		});
	}

	claim(seatId: string, claim: SeatClaim, _viewer: PotluckViewer): Promise<PotluckSeat> {
		return this.#write('POST', `${seatPath(seatId)}/claim`, claimBody(claim));
	}

	updateClaim(seatId: string, claim: SeatClaim, _viewer: PotluckViewer): Promise<PotluckSeat> {
		return this.#write('PUT', `${seatPath(seatId)}/claim`, claimBody(claim));
	}

	/** An empty-body DELETE goes without a JSON content type (the API answers 400 otherwise). */
	release(seatId: string, _viewer: PotluckViewer): Promise<PotluckSeat> {
		return this.#write('DELETE', `${seatPath(seatId)}/claim`);
	}

	async remove(seatId: string, _viewer: PotluckViewer): Promise<void> {
		await this.#api.sendJson('DELETE', seatPath(seatId));
		this.#seatsChanged.raise();
	}

	receiveRemoteChange(): void {
		this.#seatsChanged.raise();
	}

	onSeatsChanged(listener: () => void): () => void {
		return this.#seatsChanged.listen(listener);
	}

	async #write(method: 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<PotluckSeat> {
		const seat = await this.#api.sendJson<PotluckSeat>(method, path, body);
		this.#seatsChanged.raise();
		return seat;
	}
}

function claimBody(claim: SeatClaim) {
	return { waive: claim.waive, price: claim.price };
}
