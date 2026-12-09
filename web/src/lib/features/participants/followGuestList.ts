import type { Participant } from './participant.ts';
import type { ParticipantService } from './participantService.ts';

/**
 * Keeps a page's copy of the guest list current. It reads the list again whenever it changes (an invite, a join),
 * and with `refreshNow` straight away too: a prerendered public page was built with the list as it was at build
 * time, so in API mode it asks for today's. If a read fails, the page keeps what it has.
 * Returns a function that stops following (fits Svelte's `$effect` cleanup).
 */
export function followGuestList(
	service: ParticipantService,
	onPeople: (people: readonly Participant[]) => void,
	options: { refreshNow: boolean }
): () => void {
	let isFollowing = true;
	const refresh = async () => {
		try {
			const people = await service.getAll();
			if (isFollowing) {
				onPeople(people);
			}
		} catch {
			// The party server didn't answer: keep showing the list we already have.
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
