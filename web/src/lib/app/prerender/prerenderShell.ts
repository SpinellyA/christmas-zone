import type { EventService } from '#lib/features/events/eventService.ts';
import { InMemoryEventService } from '#lib/features/events/inMemoryEventService.ts';
import type { InfoService } from '#lib/features/info/infoService.ts';
import { InMemoryInfoService } from '#lib/features/info/inMemoryInfoService.ts';
import type { VenueService } from '#lib/features/location/venueService.ts';
import { InMemoryVenueService } from '#lib/features/location/inMemoryVenueService.ts';
import { InMemoryParticipantService } from '#lib/features/participants/inMemoryParticipantService.ts';
import type { ParticipantService } from '#lib/features/participants/participantService.ts';
import { InMemoryPartyService } from '#lib/features/party/inMemoryPartyService.ts';
import type { PartyService } from '#lib/features/party/partyService.ts';

/** The reads the prerendered public pages make (landing, guest list, player cards, /join). */
export interface PrerenderShell {
	readonly party: PartyService;
	readonly participants: ParticipantService;
	readonly events: EventService;
	readonly venue: VenueService;
	readonly info: InfoService;
}

/**
 * What the public pages are prerendered from when the API didn't answer the build (see `prerenderData.ts`):
 * nobody on the guest list and no program, so no demo person ever reaches the real site's HTML. The party's name and
 * dates, the venue's name and area, and the dress code are the fixed facts the API is seeded with too (the same
 * values); the browser reads the party's live dates, the guest list and the program again as soon as a page opens.
 * No player cards are prerendered; the static host's app shell serves them.
 */
export function createPrerenderShell(): PrerenderShell {
	const party = new InMemoryPartyService();
	const participants = new InMemoryParticipantService([]);
	return {
		party,
		participants,
		events: new InMemoryEventService({ party, participants, now: () => Date.now() }, []),
		venue: new InMemoryVenueService(),
		info: new InMemoryInfoService()
	};
}
