import type { SantaPairing } from './santaPairing.ts';
import { nobodyDrawsThemselves, nobodyTradesGifts } from './secretSantaPairingRules.ts';

/** The draw with the two givers' receivers exchanged; everyone else keeps theirs. */
export function swapReceivers(
	pairings: readonly SantaPairing[],
	firstSlug: string,
	secondSlug: string
): SantaPairing[] {
	const receiverOf = new Map(pairings.map((pair) => [pair.giverSlug, pair.receiverSlug]));
	const otherOf = new Map([
		[firstSlug, secondSlug],
		[secondSlug, firstSlug]
	]);
	return pairings.map((pair) => {
		const receiverSlug = receiverOf.get(otherOf.get(pair.giverSlug) ?? pair.giverSlug);
		return { giverSlug: pair.giverSlug, receiverSlug: receiverSlug ?? pair.receiverSlug };
	});
}

/**
 * Whether two friends can swap matches: afterwards nobody may be buying for themselves, and no two people may be
 * buying for each other. The API decides with the same rule (SantaSwapRules.cs).
 */
export function canSwap(pairings: readonly SantaPairing[], firstSlug: string, secondSlug: string): boolean {
	const isGiver = (slug: string) => pairings.some((pair) => pair.giverSlug === slug);
	if (firstSlug === secondSlug || !isGiver(firstSlug) || !isGiver(secondSlug)) {
		return false;
	}
	const swapped = swapReceivers(pairings, firstSlug, secondSlug);
	return nobodyDrawsThemselves(swapped) && nobodyTradesGifts(swapped);
}
