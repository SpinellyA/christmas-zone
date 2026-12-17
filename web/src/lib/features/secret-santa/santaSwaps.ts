/** Your own request to swap matches with someone. `wasDeclined` never comes with a reason. */
export interface OutgoingSwap {
	readonly id: string;
	readonly recipientSlug: string;
	readonly wasDeclined: boolean;
}

/** Someone asking you to swap. `canAccept` is false when the swap would break the draw; only you see that, not them. */
export interface IncomingSwap {
	readonly id: string;
	readonly senderSlug: string;
	readonly canAccept: boolean;
}

/** Everything one friend may know about swapping. */
export interface SantaSwaps {
	/** Everyone in the draw but you and your match. Not narrowed to what would work: that would hint at your Santa. */
	readonly canAsk: readonly string[];
	readonly outgoing: OutgoingSwap | null;
	readonly incoming: readonly IncomingSwap[];
	/** Who you last swapped with in this draw. */
	readonly swappedWithSlug: string | null;
}

export const NO_SWAPS: SantaSwaps = { canAsk: [], outgoing: null, incoming: [], swappedWithSlug: null };
