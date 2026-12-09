import type { Tab } from './tab.ts';

/** What a friend can change about their own line: agree to their number, and tank (or go back to an even split). */
export interface MyTabUpdate {
	readonly agreed: boolean;
	/** Always applied: send your current tank to keep it, or null for an even split. */
	readonly tankAmount: number | null;
}

/**
 * The Tab: the potluck's shared bill. Friends read it, agree and tank; the Host marks people paid and locks it while
 * collecting. Writes throw an `ApiProblem` with the API's words when refused, and answer the whole tab.
 */
export interface TabService {
	getTab(): Promise<Tab>;
	/** `actorSlug` is who's signed in (the API reads it from the session). */
	updateMine(update: MyTabUpdate, actorSlug: string): Promise<Tab>;
	/** Host only. */
	setPaid(slug: string, paid: boolean): Promise<Tab>;
	/** Host only. */
	setLocked(locked: boolean): Promise<Tab>;
	/** Called when the tab may have changed (a seat, a tank, an agreement, a paid mark, the lock). */
	onChanged(listener: () => void): () => void;
}
