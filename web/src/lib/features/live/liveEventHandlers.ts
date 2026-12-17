import type { AnnouncementDto } from '#lib/features/announcements/httpAnnouncementService.ts';
import { PARTY_HUB_EVENTS, type PartyHubEvent } from './partyHubEvents.ts';

interface Refetchable {
	receiveRemoteChange(): void;
}

/**
 * The API services the live updates poke. Each one raises the hook its pages already listen to
 * (`onResultsChanged`, `onPosted`, `onStateChanged`, `onSeatsChanged`, `onChanged`...), so pages don't change.
 */
export interface LiveTargets {
	readonly participants: Refetchable;
	readonly gameResults: Refetchable;
	readonly announcements: { receiveRemotePost(dto: AnnouncementDto): void };
	readonly secretSanta: Refetchable;
	readonly potluck: Refetchable;
	readonly songs: Refetchable;
	readonly activityIdeas: Refetchable;
	readonly events: Refetchable;
	readonly party: Refetchable;
	readonly tab: Refetchable;
}

export interface LiveEventHandlers {
	/** What each hub message does. */
	readonly byEvent: Readonly<Record<PartyHubEvent, (payload?: unknown) => void>>;
	/** After a dropped connection comes back: pages read again whatever may have changed meanwhile. */
	catchUp(): void;
}

/**
 * Maps each hub message onto service hooks. Only announcements use the payload (the post itself); everything
 * else is just "this changed", and the pages read it again through the normal API routes, which only answer
 * what that person may see (your own Secret Santa match, for example).
 */
export function liveEventHandlers(targets: LiveTargets): LiveEventHandlers {
	const refetchers = {
		[PARTY_HUB_EVENTS.guestsChanged]: () => targets.participants.receiveRemoteChange(),
		[PARTY_HUB_EVENTS.resultRecorded]: () => {
			targets.gameResults.receiveRemoteChange();
			targets.events.receiveRemoteChange();
		},
		[PARTY_HUB_EVENTS.secretSantaChanged]: () => targets.secretSanta.receiveRemoteChange(),
		[PARTY_HUB_EVENTS.potluckChanged]: () => targets.potluck.receiveRemoteChange(),
		[PARTY_HUB_EVENTS.songsChanged]: () => targets.songs.receiveRemoteChange(),
		[PARTY_HUB_EVENTS.activityIdeasChanged]: () => targets.activityIdeas.receiveRemoteChange(),
		[PARTY_HUB_EVENTS.programChanged]: () => targets.events.receiveRemoteChange(),
		// Events are stored relative to the party's start, so their times moved too.
		[PARTY_HUB_EVENTS.partyChanged]: () => {
			targets.party.receiveRemoteChange();
			targets.events.receiveRemoteChange();
		},
		[PARTY_HUB_EVENTS.tabChanged]: () => targets.tab.receiveRemoteChange()
	};

	return {
		byEvent: {
			...refetchers,
			[PARTY_HUB_EVENTS.announcementPosted]: (payload) =>
				targets.announcements.receiveRemotePost(payload as AnnouncementDto)
		},
		// Missed news can't be replayed as a pop-up, but the feed reads the whole list when it opens.
		catchUp: () => Object.values(refetchers).forEach((refetch) => refetch())
	};
}
