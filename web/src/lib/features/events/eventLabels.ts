import { eventFormatLabel } from './eventFormat.ts';
import { eventTypeInfo } from './eventType.ts';
import type { PartyEvent } from './partyEvent.ts';
import type { EventState } from './programSnapshot.ts';

/** What's happening right now, in the event's own words ("Dinner's on", "Playing now"). */
export function liveWordFor(event: PartyEvent): string {
	switch (event.type) {
		case 'Meal':
			return 'Eating now';
		case 'Game':
		case 'Tournament':
			return 'Playing now';
		case 'GiftExchange':
			return 'Gifts going round';
		case 'Toast':
			return 'Glasses up';
		case 'FreeTime':
			return 'On now';
	}
}

/** The status word under an event's title. */
export function stateWordFor(event: PartyEvent, state: EventState): string {
	switch (state) {
		case 'Now':
			return liveWordFor(event);
		case 'Next':
			return 'Up next';
		case 'Done':
			return event.results ? 'Played' : 'Done';
		default:
			return 'Coming up';
	}
}

/** "Game · Pairs · 5 / 3 / 1 pts" under an event's title. */
export function eventMetaLine(event: PartyEvent): string {
	const parts = [eventTypeInfo(event.type).label];
	if (event.type === 'Game' && event.format !== 'Everyone') {
		parts.push(formatSentence(event));
	}
	if (event.scoring === 'Podium') {
		parts.push('5 / 3 / 1 pts');
	} else if (event.scoring === 'Tournament') {
		parts.push('Knockout, 5 / 3 / 1 pts');
	}
	return parts.join(' · ');
}

/** How the scoring reads on an event page. */
export function scoringSentence(event: PartyEvent): string {
	switch (event.scoring) {
		case 'Podium':
			return event.format === 'Teams'
				? '1st = 5, 2nd = 3, 3rd = 1 for every team member'
				: event.format === 'Pairs'
					? '1st = 5, 2nd = 3, 3rd = 1 for each partner'
					: '1st = 5, 2nd = 3, 3rd = 1';
		case 'Tournament':
			return 'Champion 5, finalist 3, both semi-finalists 1';
		default:
			return 'No points. Just the night.';
	}
}

/** "Solo", "Pairs", "3 teams", "Everyone together", or "One on one" for a bracket. */
export function formatSentence(event: PartyEvent): string {
	if (event.scoring === 'Tournament') {
		return 'One on one';
	}
	if (event.format === 'Teams') {
		return event.teams.length > 0 ? `${event.teams.length} teams` : 'Teams';
	}
	return eventFormatLabel(event.format);
}
