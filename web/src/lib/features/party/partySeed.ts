import { at } from '#lib/shared/time/partyTime.ts';
import type { PartyDetails } from './partyDetails.ts';
import { partyNightAt } from './partyNight.ts';

/**
 * Party facts, the same as the API's `PartySeed.cs`. The date and start time are confirmed; the end time is a
 * "we'll see" (somewhere between midnight and 3 AM), so the party counts as live until 3 AM. The Host moves the dates
 * and the draw date from Admin. The budget and the draw date are placeholders. Wishlists lock when the names are drawn,
 * so the lock is the draw date.
 */
export const partySeed: PartyDetails = {
	name: 'TheChristmasZone 2026',
	shortName: 'TCZ',
	tagline: 'One night. Twelve friends. Zero chill.',
	startsAt: partyNightAt(19, 0),
	endsAt: partyNightAt(3, 0),
	isDateConfirmed: true,
	secretSantaDrawOn: at(2026, 12, 9, 20, 0),
	wishlistLocksOn: at(2026, 12, 9, 20, 0),
	giftsDueAt: partyNightAt(22, 30),
	exchangeAt: partyNightAt(22, 45),
	awardsRevealAt: partyNightAt(23, 30),
	giftBudget: '₱1,000',
	secretSantaRules: [
		'Budget is ₱1,000 (placeholder). Thoughtful beats expensive.',
		"One gift, wrapped, with a name tag showing the receiver's name only.",
		'Bring it by 10:30 PM and leave it under the tree.',
		'Write your wishlist before the draw: it locks when the names are drawn.',
		'Keep your match secret until the exchange.'
	]
};
