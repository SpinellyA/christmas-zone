export interface WishlistItem {
	readonly id: string;
	readonly title: string;
	readonly note?: string;
	/** Free text like "~₱300". */
	readonly priceHint?: string;
}
