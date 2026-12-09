import type { EventService } from './eventService.ts';
import type { PartyEvent } from './partyEvent.ts';

/**
 * Keeps a page's copy of the program current: it reads the events again whenever they change (the Host edits one,
 * records a podium, advances a bracket, or moves the party), and with `refreshNow` straight away too (a prerendered
 * page has the program as it was at build time). If a read fails, the page keeps what it has.
 * Returns a function that stops following (fits Svelte's `$effect` cleanup).
 */
export function followProgram(
	service: EventService,
	onEvents: (events: readonly PartyEvent[]) => void,
	options: { refreshNow: boolean } = { refreshNow: false }
): () => void {
	let isFollowing = true;
	const refresh = async () => {
		try {
			const events = await service.getEvents();
			if (isFollowing) {
				onEvents(events);
			}
		} catch {
			// The party server didn't answer: keep showing the program we already have.
		}
	};
	if (options.refreshNow) {
		void refresh();
	}
	const stopListening = service.onChanged(() => void refresh());
	return () => {
		isFollowing = false;
		stopListening();
	};
}
