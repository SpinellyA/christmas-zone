import { totalOf } from '#lib/features/tab/tabCalculator.ts';
import { isOpenSeat, type PotluckSeat } from './potluckSeat.ts';

/** The table at a glance: what's still open, and what's on The Tab so far. */
export interface PotluckSummary {
	readonly openSeats: number;
	/** Claimed and not waived: what The Tab splits. */
	readonly onTheTab: number;
	readonly waivedSeats: number;
}

export function potluckSummaryOf(seats: readonly PotluckSeat[]): PotluckSummary {
	return {
		openSeats: seats.filter(isOpenSeat).length,
		onTheTab: totalOf(seats),
		waivedSeats: seats.filter((seat) => seat.claimedBySlug !== null && seat.waived).length
	};
}

/** "3 seats still open." / "Every seat is claimed. That's a feast." */
export function openSeatsLine(openSeats: number): string {
	if (openSeats === 0) {
		return "Every seat is claimed. That's a feast.";
	}
	return openSeats === 1 ? 'One seat still open.' : `${openSeats} seats still open.`;
}
