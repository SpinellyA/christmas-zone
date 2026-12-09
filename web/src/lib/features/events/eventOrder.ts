import type { PartyEvent } from './partyEvent.ts';

/**
 * The program runs by start time, so the Host's order only matters between events that start at the same minute
 * (two things at once, in different rooms). These say when "move up/down" means anything, and what to send.
 */
export function reorderChoicesAt(
	ordered: readonly PartyEvent[],
	index: number
): { canMoveUp: boolean; canMoveDown: boolean } {
	const event = ordered[index];
	return {
		canMoveUp: index > 0 && ordered[index - 1].startsAt === event.startsAt,
		canMoveDown: index < ordered.length - 1 && ordered[index + 1].startsAt === event.startsAt
	};
}

/** Every slug, in the new order, with this event swapped with its same-minute neighbour. */
export function slugsAfterMove(
	ordered: readonly PartyEvent[],
	slug: string,
	direction: 'up' | 'down'
): string[] {
	const slugs = ordered.map((event) => event.slug);
	const index = slugs.indexOf(slug);
	const other = direction === 'up' ? index - 1 : index + 1;
	if (index < 0 || other < 0 || other >= slugs.length) {
		return slugs;
	}
	[slugs[index], slugs[other]] = [slugs[other], slugs[index]];
	return slugs;
}

/** True when some events share a start minute, so the list explains what the arrows are for. */
export function hasSameMinuteEvents(ordered: readonly PartyEvent[]): boolean {
	return ordered.some((event, index) => index > 0 && ordered[index - 1].startsAt === event.startsAt);
}
