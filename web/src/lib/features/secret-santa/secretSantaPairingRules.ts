import type { SantaPairing } from './santaPairing.ts';

/** Checks that a Secret Santa draw is fair, and splits it into gift loops for the reveal. */

export function nobodyDrawsThemselves(pairings: readonly SantaPairing[]): boolean {
	return pairings.every((pair) => pair.giverSlug !== pair.receiverSlug);
}

/** No two people buy for each other (a loop of two would give both Santas away). */
export function nobodyTradesGifts(pairings: readonly SantaPairing[]): boolean {
	const receiverOf = new Map(pairings.map((pair) => [pair.giverSlug, pair.receiverSlug]));
	return pairings.every((pair) => receiverOf.get(pair.receiverSlug) !== pair.giverSlug);
}

export function everyoneGivesOnce(
	pairings: readonly SantaPairing[],
	participantSlugs: readonly string[]
): boolean {
	return hasEachExactlyOnce(
		pairings.map((pair) => pair.giverSlug),
		participantSlugs
	);
}

export function everyoneReceivesOnce(
	pairings: readonly SantaPairing[],
	participantSlugs: readonly string[]
): boolean {
	return hasEachExactlyOnce(
		pairings.map((pair) => pair.receiverSlug),
		participantSlugs
	);
}

export function isValidDraw(
	pairings: readonly SantaPairing[],
	participantSlugs: readonly string[]
): boolean {
	return (
		nobodyDrawsThemselves(pairings) &&
		everyoneGivesOnce(pairings, participantSlugs) &&
		everyoneReceivesOnce(pairings, participantSlugs)
	);
}

/**
 * Follows giver → receiver → their receiver... until it gets back to the start.
 * A valid draw splits into one or more closed loops; each loop is returned in gift order.
 */
export function giftLoops(pairings: readonly SantaPairing[]): string[][] {
	const receiverOf = new Map(pairings.map((pair) => [pair.giverSlug, pair.receiverSlug]));
	const visited = new Set<string>();
	const loops: string[][] = [];

	for (const start of pairings.map((pair) => pair.giverSlug)) {
		if (visited.has(start)) {
			continue;
		}
		const loop: string[] = [];
		let current: string | undefined = start;
		while (current !== undefined && !visited.has(current)) {
			visited.add(current);
			loop.push(current);
			current = receiverOf.get(current);
		}
		loops.push(loop);
	}
	return loops;
}

function hasEachExactlyOnce(slugs: readonly string[], expected: readonly string[]): boolean {
	return (
		slugs.length === expected.length &&
		new Set(slugs).size === slugs.length &&
		expected.every((slug) => slugs.includes(slug))
	);
}
