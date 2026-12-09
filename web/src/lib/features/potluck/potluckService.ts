import type { PotluckViewer } from './potluckRules.ts';
import type { PotluckSeat } from './potluckSeat.ts';

export interface NewSeat {
	readonly category: string;
	readonly label: string;
	readonly price: number;
}

/** Claiming (or changing your claim): waive it or not, and optionally what it really cost. */
export interface SeatClaim {
	readonly waive: boolean;
	/** Null keeps the seat's price. */
	readonly price: number | null;
}

/**
 * The potluck table. Every write is made as `viewer` (with the API, the session decides who that is) and throws an
 * `ApiProblem` with the API's words when it's refused: a seat someone just took (409), not yours (403), the tab
 * locked (409).
 */
export interface PotluckService {
	/** In category order, then oldest first. */
	getSeats(): Promise<readonly PotluckSeat[]>;
	openSeat(seat: NewSeat, viewer: PotluckViewer): Promise<PotluckSeat>;
	claim(seatId: string, claim: SeatClaim, viewer: PotluckViewer): Promise<PotluckSeat>;
	updateClaim(seatId: string, claim: SeatClaim, viewer: PotluckViewer): Promise<PotluckSeat>;
	release(seatId: string, viewer: PotluckViewer): Promise<PotluckSeat>;
	remove(seatId: string, viewer: PotluckViewer): Promise<void>;
	/** Called when seats may have changed. Returns a function that stops listening. */
	onSeatsChanged(listener: () => void): () => void;
}
