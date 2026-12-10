import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { PartyDetails } from './partyDetails.ts';

export interface PartyService {
	getDetails(): Promise<PartyDetails>;
	/**
	 * Host only: moves the party. Events are stored relative to the start, so the whole program moves with it.
	 * Refused (409) when shortening the party would leave an event starting after the end.
	 */
	setDates(startsAt: Instant, endsAt: Instant): Promise<PartyDetails>;
	/** Host only: the Secret Santa budget as it's shown, like "₱500 to ₱800". */
	setGiftBudget(giftBudget: string): Promise<PartyDetails>;
	/** Called when the party details may have changed (its dates, the draw date, the exchange time). */
	onChanged(listener: () => void): () => void;
}
