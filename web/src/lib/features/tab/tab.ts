import type { Participant } from '#lib/features/participants/participant.ts';

/** Where a friend is with the tab: hasn't agreed yet, agreed to their number, or the Host marked them paid. */
export type TabStatus = 'Pending' | 'Agreed' | 'Paid';

/** One friend's line on The Tab. All amounts are whole pesos. */
export interface TabMember {
	readonly participant: Participant;
	/** What they owe toward the total (their tank, or their part of the even split). */
	readonly share: number;
	/** What they already spent on seats they claimed and didn't waive. */
	readonly fronted: number;
	/** share − fronted: positive pays the Host's pot, negative gets paid back. */
	readonly net: number;
	/** The amount they chose to pay, or null for an even split. */
	readonly tankAmount: number | null;
	/** False when their tank has fallen below the fair share (the total grew): they split evenly until they set a new one. */
	readonly tankActive: boolean;
	readonly status: TabStatus;
	/** The net they agreed to, or null. */
	readonly agreedNet: number | null;
	/** They agreed, but their number has changed since. */
	readonly agreementStale: boolean;
}

/** One claimed, non-waived seat: what's on the tab and who fronted it. */
export interface PotLine {
	readonly seatId: string;
	readonly label: string;
	readonly category: string;
	readonly price: number;
	readonly claimedBy: string;
}

/** The shared bill for the potluck (`GET /api/tab`). */
export interface Tab {
	readonly total: number;
	readonly fairShare: number;
	/** The Host is collecting: prices, claims, waivers and tanks can't change. */
	readonly locked: boolean;
	/** Sorted by slug. */
	readonly members: readonly TabMember[];
	readonly potLines: readonly PotLine[];
}

export const TAB_LOCKED_MESSAGE =
	"The tab is locked while the Host collects, so prices, claims, waivers and tanks can't change right now.";
