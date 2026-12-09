/**
 * One seat at the potluck table: something the night needs (a dish, ice, plates), with a price in whole pesos.
 * Anyone can open a seat; one friend claims it and brings it. A claimer can waive it ("I've got this one"), which
 * keeps it off The Tab.
 */
export interface PotluckSeat {
	readonly id: string;
	readonly category: string;
	/** What it is: "Lechon", "Ice, 4 bags". */
	readonly label: string;
	/** Whole pesos: the opener's estimate, or what the claimer says it really cost. */
	readonly price: number;
	/** Who opened it; null for seats from before anyone could. */
	readonly openedBySlug: string | null;
	/** Null while open. */
	readonly claimedBySlug: string | null;
	/** The claimer covers it, so it's not on The Tab. */
	readonly waived: boolean;
}

export function isOpenSeat(seat: PotluckSeat): boolean {
	return seat.claimedBySlug === null;
}
