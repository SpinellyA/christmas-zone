export interface Award {
	readonly name: string;
	/** Left out while the API keeps the awards sealed (before the reveal time, by the server's clock). */
	readonly description?: string;
	/** Left out while the API keeps the awards sealed. */
	readonly winnerSlug?: string;
}
