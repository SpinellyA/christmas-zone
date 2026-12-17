import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
import type { PartyPhase } from '#lib/features/party/partyPhase.ts';
import type { SecretSantaState } from '#lib/features/secret-santa/secretSantaState.ts';
import { shortDate, time } from '#lib/shared/time/partyTime.ts';

/** What the "Your Secret Santa" line on Home says, and whether its light is sodium. */
export interface SantaNudge {
	readonly headline: string;
	readonly body: string;
	readonly isHighlighted: boolean;
}

/**
 * Picks the Home Secret Santa card's copy from the party phase and the Secret Santa state.
 * Only the weeks before the party have something for you to do, so only those are lit in sodium.
 */
export function santaNudgeFor(
	phase: PartyPhase,
	state: SecretSantaState,
	hasEmptyWishlist: boolean,
	party: PartyDetails,
	hasSwapRequest = false
): SantaNudge {
	if (state === 'Drawn' && hasSwapRequest) {
		return {
			headline: 'Someone wants to swap matches.',
			body: 'Take a look and give them an answer.',
			isHighlighted: true
		};
	}
	if (state === 'Revealed') {
		return {
			headline: 'The gifts are out.',
			body: 'See who gave to whom, all the way around the circle.',
			isHighlighted: false
		};
	}
	switch (phase) {
		case 'Before':
			return beforeTheParty(state, hasEmptyWishlist, party);
		case 'Live':
			return {
				headline: `Gifts swap at ${time(party.exchangeAt)}.`,
				body: 'Got yours under the tree? Your match is one tap away if you need a reminder.',
				isHighlighted: false
			};
		default:
			return {
				headline: "That's a wrap on the gifts.",
				body: 'The full circle of who gave to whom shows up here once the Head Elf reveals it.',
				isHighlighted: false
			};
	}
}

function beforeTheParty(
	state: SecretSantaState,
	hasEmptyWishlist: boolean,
	party: PartyDetails
): SantaNudge {
	if (state === 'NotDrawn') {
		return {
			headline: `Names get drawn on ${shortDate(party.secretSantaDrawOn)}.`,
			body: 'Add a few ideas to your wishlist so your Secret Santa has a head start.',
			isHighlighted: true
		};
	}
	const body = hasEmptyWishlist
		? "See who you're buying for, and add something to your own wishlist."
		: "Press and hold the city to see who you're buying for.";
	return { headline: "See who you're buying for.", body, isHighlighted: true };
}
