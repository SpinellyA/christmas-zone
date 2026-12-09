import type { Instant } from '#lib/shared/time/partyTime.ts';

export interface PartyDetails {
	readonly name: string;
	readonly shortName: string;
	readonly tagline: string;
	readonly startsAt: Instant;
	readonly endsAt: Instant;
	readonly isDateConfirmed: boolean;
	readonly secretSantaDrawOn: Instant;
	readonly wishlistLocksOn: Instant;
	readonly giftsDueAt: Instant;
	readonly exchangeAt: Instant;
	readonly awardsRevealAt: Instant;
	readonly giftBudget: string;
	readonly secretSantaRules: readonly string[];
}
