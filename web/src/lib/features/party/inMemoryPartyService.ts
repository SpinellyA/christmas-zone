import { partyLengthMinutes, startAtOffset } from '#lib/features/events/eventTime.ts';
import { EventSource } from '#lib/shared/events/eventSource.ts';
import { refusal } from '#lib/shared/http/refusal.ts';
import type { Instant } from '#lib/shared/time/partyTime.ts';
import { partyDatesProblem, strandedEventMessage } from './partyDateRules.ts';
import type { PartyDetails } from './partyDetails.ts';
import type { PartyService } from './partyService.ts';
import { partySeed } from './partySeed.ts';

/**
 * What the mock party reads from the other mock services, as the API reads them from its other tables.
 * Wired up once in `services.ts` (they're made after the party).
 */
export interface InMemoryPartyLinks {
	/** The title of the first event that would start at or after this many minutes into the party, or null. */
	firstEventStartingFrom(minutes: number): string | null;
	/** When the gift exchange event starts, in minutes after the party starts; null with no such event. */
	giftExchangeOffsetMinutes(): number | null;
	/** The Secret Santa draw date (wishlists lock then too). */
	secretSantaDrawAt(): Instant;
}

/** The mock party details. The Host can move the dates (and everything relative to them moves along). */
export class InMemoryPartyService implements PartyService {
	#details: PartyDetails;
	#links: InMemoryPartyLinks | null = null;
	readonly #changed = new EventSource();

	constructor(seed: PartyDetails = partySeed) {
		this.#details = seed;
	}

	link(links: InMemoryPartyLinks): void {
		this.#links = links;
	}

	/** The details right now, worked out like the API's `PartyDetailsReader`. */
	get current(): PartyDetails {
		const details = this.#details;
		const exchangeOffset = this.#links?.giftExchangeOffsetMinutes() ?? null;
		const drawAt = this.#links?.secretSantaDrawAt() ?? details.secretSantaDrawOn;
		return {
			...details,
			exchangeAt:
				exchangeOffset === null ? details.exchangeAt : startAtOffset(details.startsAt, exchangeOffset),
			secretSantaDrawOn: drawAt,
			wishlistLocksOn: drawAt
		};
	}

	async getDetails(): Promise<PartyDetails> {
		return this.current;
	}

	async setDates(startsAt: Instant, endsAt: Instant): Promise<PartyDetails> {
		const problem = partyDatesProblem(startsAt, endsAt);
		if (problem) {
			throw refusal(400, problem, 'endsAt');
		}
		const stranded = this.#links?.firstEventStartingFrom(partyLengthMinutes(startsAt, endsAt));
		if (stranded) {
			throw refusal(409, strandedEventMessage(stranded));
		}
		const shift = startsAt - this.#details.startsAt;
		this.#details = {
			...this.#details,
			startsAt,
			endsAt,
			giftsDueAt: this.#details.giftsDueAt + shift,
			exchangeAt: this.#details.exchangeAt + shift,
			awardsRevealAt: this.#details.awardsRevealAt + shift
		};
		this.#changed.raise();
		return this.current;
	}

	async setGiftBudget(giftBudget: string): Promise<PartyDetails> {
		this.#details = { ...this.#details, giftBudget: giftBudget.trim() };
		this.#changed.raise();
		return this.current;
	}

	/** The draw date moved (the mock Secret Santa calls this, as the API sends `PartyChanged`). */
	announceChange(): void {
		this.#changed.raise();
	}

	onChanged(listener: () => void): () => void {
		return this.#changed.listen(listener);
	}
}
