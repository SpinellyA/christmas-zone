import { InMemoryTabLock } from '#lib/features/tab/inMemoryTabLock.ts';
import { TAB_LOCKED_MESSAGE } from '#lib/features/tab/tab.ts';
import { EventSource } from '#lib/shared/events/eventSource.ts';
import { ApiProblem } from '#lib/shared/http/apiProblem.ts';
import { refusal } from '#lib/shared/http/refusal.ts';
import { newId } from '#lib/shared/ids/newId.ts';
import { categoryOrderOf, PICK_A_CATEGORY, potluckCategories } from './potluckCategories.ts';
import {
	ALREADY_CLAIMED,
	CANNOT_DELETE,
	NOT_YOUR_CLAIM,
	PRICE_OUT_OF_RANGE,
	seatProblem,
	type PotluckViewer
} from './potluckRules.ts';
import type { PotluckSeat } from './potluckSeat.ts';
import { createPotluckSeed } from './potluckSeed.ts';
import type { NewSeat, PotluckService, SeatClaim } from './potluckService.ts';

/** The mock potluck table, with the API's rules and messages. Everything resets when the page reloads. */
export class InMemoryPotluckService implements PotluckService {
	#seats: PotluckSeat[];
	readonly #lock: InMemoryTabLock;
	readonly #seatsChanged = new EventSource();

	constructor(lock: InMemoryTabLock = new InMemoryTabLock(), seed: PotluckSeat[] = createPotluckSeed()) {
		this.#lock = lock;
		this.#seats = seed;
	}

	/** Right now, for the mock tab. */
	get seats(): readonly PotluckSeat[] {
		return this.#seats;
	}

	async getSeats(): Promise<readonly PotluckSeat[]> {
		// Category order, then oldest first (the array is in the order seats were opened).
		return this.#seats
			.map((seat, index) => ({ seat, index }))
			.sort((a, b) => categoryOrderOf(a.seat.category) - categoryOrderOf(b.seat.category) || a.index - b.index)
			.map(({ seat }) => seat);
	}

	async openSeat(seat: NewSeat, viewer: PotluckViewer): Promise<PotluckSeat> {
		if (!potluckCategories.includes(seat.category)) {
			throw refusal(400, PICK_A_CATEGORY, 'category');
		}
		const problem = seatProblem(seat.label, seat.price);
		if (problem) {
			throw refusal(400, problem.message, problem.field);
		}
		const opened: PotluckSeat = {
			id: newId(),
			category: seat.category,
			label: seat.label.trim(),
			price: seat.price,
			openedBySlug: viewer.slug,
			claimedBySlug: null,
			waived: false
		};
		this.#seats = [...this.#seats, opened];
		this.#seatsChanged.raise();
		return opened;
	}

	async claim(seatId: string, claim: SeatClaim, viewer: PotluckViewer): Promise<PotluckSeat> {
		this.#refuseWhileLocked();
		this.#checkPrice(claim.price);
		const seat = this.#require(seatId);
		if (seat.claimedBySlug !== null) {
			throw refusal(409, ALREADY_CLAIMED);
		}
		return this.#save({ ...seat, claimedBySlug: viewer.slug, waived: claim.waive, price: claim.price ?? seat.price });
	}

	async updateClaim(seatId: string, claim: SeatClaim, viewer: PotluckViewer): Promise<PotluckSeat> {
		const seat = this.#require(seatId);
		if (seat.claimedBySlug !== viewer.slug) {
			throw refusal(403, NOT_YOUR_CLAIM);
		}
		this.#refuseWhileLocked();
		this.#checkPrice(claim.price);
		return this.#save({ ...seat, waived: claim.waive, price: claim.price ?? seat.price });
	}

	async release(seatId: string, viewer: PotluckViewer): Promise<PotluckSeat> {
		const seat = this.#require(seatId);
		if (seat.claimedBySlug !== viewer.slug) {
			throw refusal(403, NOT_YOUR_CLAIM);
		}
		this.#refuseWhileLocked();
		return this.#save({ ...seat, claimedBySlug: null, waived: false });
	}

	async remove(seatId: string, viewer: PotluckViewer): Promise<void> {
		const seat = this.#require(seatId);
		const isUnclaimedOpener = seat.claimedBySlug === null && seat.openedBySlug === viewer.slug;
		if (!viewer.isHost && !isUnclaimedOpener) {
			throw refusal(403, CANNOT_DELETE);
		}
		if (seat.claimedBySlug !== null) {
			this.#refuseWhileLocked();
		}
		this.#seats = this.#seats.filter((candidate) => candidate.id !== seatId);
		this.#seatsChanged.raise();
	}

	onSeatsChanged(listener: () => void): () => void {
		return this.#seatsChanged.listen(listener);
	}

	#refuseWhileLocked(): void {
		if (this.#lock.locked) {
			throw refusal(409, TAB_LOCKED_MESSAGE);
		}
	}

	#checkPrice(price: number | null): void {
		if (price !== null && (!Number.isInteger(price) || price < 0 || price > 1_000_000)) {
			throw refusal(400, PRICE_OUT_OF_RANGE, 'price');
		}
	}

	#require(seatId: string): PotluckSeat {
		const seat = this.#seats.find((candidate) => candidate.id === seatId);
		if (!seat) {
			throw new ApiProblem(404, [], `404: no seat ${seatId}`);
		}
		return seat;
	}

	#save(seat: PotluckSeat): PotluckSeat {
		this.#seats = this.#seats.map((existing) => (existing.id === seat.id ? seat : existing));
		this.#seatsChanged.raise();
		return seat;
	}
}
