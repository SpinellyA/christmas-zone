import type { PartyDetails } from '#lib/features/party/partyDetails.ts';

/**
 * The short "what to bring" list on the invite page. It's built from the public party details (the gift budget),
 * because the full Info page is for signed-in friends only; it says the same things in fewer words.
 */
export function whatToBring(party: PartyDetails): readonly string[] {
	return [
		`A wrapped Secret Santa gift, around ${party.giftBudget}`,
		'A dish for the potluck table',
		'Your phone, charged, for the games and the photos'
	];
}
