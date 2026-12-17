/**
 * The composition root: the one place that picks an implementation for every service.
 *
 * When `VITE_API_URL` is set (e.g. "http://localhost:5300", or "/" when the API serves this site from its own
 * address), everything goes to the .NET API in `api/`
 * through the `Http...` services, with the session token on every call: reads, sign-in and every write.
 * When it isn't, everything runs on the in-memory mock data, with the API's rules. Pages only see the interfaces.
 * With the API, `liveUpdates` also keeps a SignalR connection open, so other people's changes show up live.
 */
import { building } from '$app/env';
import type { ActivityIdeaService } from '#lib/features/activities/activityIdeaService.ts';
import { HttpActivityIdeaService } from '#lib/features/activities/httpActivityIdeaService.ts';
import { InMemoryActivityIdeaService } from '#lib/features/activities/inMemoryActivityIdeaService.ts';
import type { AnnouncementService } from '#lib/features/announcements/announcementService.ts';
import { AnnouncementSimulator } from '#lib/features/announcements/announcementSimulator.ts';
import { HttpAnnouncementService } from '#lib/features/announcements/httpAnnouncementService.ts';
import { InMemoryAnnouncementService } from '#lib/features/announcements/inMemoryAnnouncementService.ts';
import type { AwardService } from '#lib/features/awards/awardService.ts';
import { HttpAwardService } from '#lib/features/awards/httpAwardService.ts';
import { InMemoryAwardService } from '#lib/features/awards/inMemoryAwardService.ts';
import { DemoPartyClock } from '#lib/features/clock/demoPartyClock.ts';
import type { EventService } from '#lib/features/events/eventService.ts';
import { HttpEventService } from '#lib/features/events/httpEventService.ts';
import { InMemoryEventService } from '#lib/features/events/inMemoryEventService.ts';
import { HttpInfoService } from '#lib/features/info/httpInfoService.ts';
import type { InfoService } from '#lib/features/info/infoService.ts';
import { InMemoryInfoService } from '#lib/features/info/inMemoryInfoService.ts';
import type { AdminInviteService } from '#lib/features/invites/adminInviteService.ts';
import { HttpAdminInviteService } from '#lib/features/invites/httpAdminInviteService.ts';
import { InMemoryAdminInviteService } from '#lib/features/invites/inMemoryAdminInviteService.ts';
import { demoToolsEnabled } from '#lib/features/join/demoTools.ts';
import { HttpJoinService } from '#lib/features/join/httpJoinService.ts';
import { InMemoryJoinService } from '#lib/features/join/inMemoryJoinService.ts';
import type { JoinService } from '#lib/features/join/joinService.ts';
import { CalculatedLeaderboardService } from '#lib/features/leaderboard/calculatedLeaderboardService.ts';
import { EventGameResultService } from '#lib/features/leaderboard/eventGameResultService.ts';
import type { GameResultService } from '#lib/features/leaderboard/gameResultService.ts';
import { HttpGameResultService } from '#lib/features/leaderboard/httpGameResultService.ts';
import { HttpLeaderboardService } from '#lib/features/leaderboard/httpLeaderboardService.ts';
import type { LeaderboardService } from '#lib/features/leaderboard/leaderboardService.ts';
import { liveEventHandlers } from '#lib/features/live/liveEventHandlers.ts';
import { PartyLiveUpdates } from '#lib/features/live/partyLiveUpdates.ts';
import { HttpVenueService } from '#lib/features/location/httpVenueService.ts';
import { InMemoryVenueService } from '#lib/features/location/inMemoryVenueService.ts';
import type { VenueService } from '#lib/features/location/venueService.ts';
import type { AdminLocationService } from '#lib/features/locations/adminLocationService.ts';
import { HttpAdminLocationService } from '#lib/features/locations/httpAdminLocationService.ts';
import { InMemoryAdminLocationService } from '#lib/features/locations/inMemoryAdminLocationService.ts';
import type { GlowColorService } from '#lib/features/participants/glowColorService.ts';
import { HttpGlowColorService } from '#lib/features/participants/httpGlowColorService.ts';
import { HttpParticipantService } from '#lib/features/participants/httpParticipantService.ts';
import { InMemoryParticipantService } from '#lib/features/participants/inMemoryParticipantService.ts';
import { InMemoryGlowColorService } from '#lib/features/participants/inMemoryGlowColorService.ts';
import { hasJoined } from '#lib/features/participants/participant.ts';
import type { ParticipantService } from '#lib/features/participants/participantService.ts';
import type { DisplaySessionService } from '#lib/features/party-mode/displaySessionService.ts';
import { HttpDisplaySessionService } from '#lib/features/party-mode/httpDisplaySessionService.ts';
import { HttpPartyService } from '#lib/features/party/httpPartyService.ts';
import { InMemoryPartyService } from '#lib/features/party/inMemoryPartyService.ts';
import type { PartyService } from '#lib/features/party/partyService.ts';
import { partySeed } from '#lib/features/party/partySeed.ts';
import { HttpSongRequestService } from '#lib/features/playlist/httpSongRequestService.ts';
import { InMemorySongRequestService } from '#lib/features/playlist/inMemorySongRequestService.ts';
import type { SongRequestService } from '#lib/features/playlist/songRequestService.ts';
import { HttpPotluckService } from '#lib/features/potluck/httpPotluckService.ts';
import { InMemoryPotluckService } from '#lib/features/potluck/inMemoryPotluckService.ts';
import type { PotluckService } from '#lib/features/potluck/potluckService.ts';
import { HttpSecretSantaService } from '#lib/features/secret-santa/httpSecretSantaService.ts';
import { HttpSantaSwapService } from '#lib/features/secret-santa/httpSantaSwapService.ts';
import { HttpWishlistService } from '#lib/features/secret-santa/httpWishlistService.ts';
import { InMemorySecretSantaService } from '#lib/features/secret-santa/inMemorySecretSantaService.ts';
import { InMemorySantaSwapService } from '#lib/features/secret-santa/inMemorySantaSwapService.ts';
import { InMemoryWishlistService } from '#lib/features/secret-santa/inMemoryWishlistService.ts';
import type { SantaSwapService } from '#lib/features/secret-santa/santaSwapService.ts';
import type { SecretSantaService } from '#lib/features/secret-santa/secretSantaService.ts';
import type { WishlistService } from '#lib/features/secret-santa/wishlistService.ts';
import { HttpTabService } from '#lib/features/tab/httpTabService.ts';
import { InMemoryTabLock } from '#lib/features/tab/inMemoryTabLock.ts';
import { InMemoryTabService } from '#lib/features/tab/inMemoryTabService.ts';
import type { TabService } from '#lib/features/tab/tabService.ts';
import { prerenderData } from '#lib/app/prerender/prerenderData.ts';
import { createPrerenderShell } from '#lib/app/prerender/prerenderShell.ts';
import { localBrowserStorage } from '#lib/shared/browser/browserStorage.ts';
import { apiBaseUrl } from '#lib/shared/http/apiBaseUrl.ts';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { SessionTokenStore } from '#lib/shared/http/sessionTokenStore.ts';

const configuredApiUrl = apiBaseUrl();

/**
 * Building with an API that didn't answer (asleep or deploying), or a same-origin build (`VITE_API_URL=/`, where no
 * API runs while the image builds): the public pages are prerendered from a neutral shell
 * (no people, no program) and read the real data in the browser. See `prerender/prerenderData.ts`.
 */
const shell =
	prerenderData({
		isBuilding: building,
		apiUrl: configuredApiUrl,
		apiAnsweredAtBuild: __TCZ_API_ANSWERED_AT_BUILD__
	}) === 'shell'
		? createPrerenderShell()
		: null;

/** With the API, the session token of whoever signed in on this device; null on the mock data. */
export const sessionTokens = configuredApiUrl ? new SessionTokenStore(localBrowserStorage) : null;
const api = configuredApiUrl ? new ApiClient(configuredApiUrl, undefined, sessionTokens) : null;

/** True when the app talks to the API; false on the in-memory mock data. */
export const isUsingApi = configuredApiUrl !== null;

/**
 * The prototype's demo tools (pick who you are, "any six digits work") skip the code, so they only
 * exist on the mock data. With the API, the only way in is an invite link + code, or tag + code.
 */
export const areDemoToolsEnabled = demoToolsEnabled(configuredApiUrl);

/**
 * Whether reads that need sign-in (leaderboard, games, news...) can succeed right now: always on the
 * mock data; with the API, only once someone has signed in on this device. Public pages check this
 * before asking for private extras, so a visitor isn't bounced to /join.
 */
export function canReadPrivateData(): boolean {
	return sessionTokens === null || sessionTokens.accessToken !== null;
}

/** The demo clock that every page reads "now" from (see `appState.svelte.ts` for the ticking, reactive one). */
export const partyClock = new DemoPartyClock();

/**
 * The mock data, wired together the way the API's tables are: the program follows the party's start, the party
 * reads the gift exchange's time and the draw date back, the tab is worked out from the potluck and shares its lock.
 */
function createMockServices() {
	const participants = new InMemoryParticipantService();
	const party = new InMemoryPartyService();
	const events = new InMemoryEventService({
		party,
		participants,
		now: () => partyClock.now
	});
	const joinedCount = async () => (await participants.getAll()).filter(hasJoined).length;
	const secretSanta = new InMemorySecretSantaService(
		{
			now: () => partyClock.now,
			partyStartsAt: () => party.current.startsAt,
			exchangeAt: () => party.current.exchangeAt,
			joinedCount,
			onDrawDateChanged: () => party.announceChange()
		},
		partySeed.secretSantaDrawOn
	);
	party.link({
		firstEventStartingFrom: (minutes) => events.firstEventStartingFrom(minutes),
		giftExchangeOffsetMinutes: () => events.giftExchangeOffsetMinutes(),
		secretSantaDrawAt: () => secretSanta.drawAt
	});
	const tabLock = new InMemoryTabLock();
	const potluck = new InMemoryPotluckService(tabLock);
	return {
		participants,
		party,
		events,
		secretSanta,
		wishlists: new InMemoryWishlistService(
			async () => (await secretSanta.getStatus()).wishlistsLocked
		),
		gameResults: new EventGameResultService(events),
		potluck,
		tab: new InMemoryTabService(potluck, participants, tabLock)
	};
}

const mock = api ? null : createMockServices();

// With the API, the services that live updates refresh. Made here once, so the hub connection can reach them.
const live = api
	? {
			participants: new HttpParticipantService(api),
			gameResults: new HttpGameResultService(api),
			announcements: new HttpAnnouncementService(api),
			secretSanta: new HttpSecretSantaService(api),
			potluck: new HttpPotluckService(api),
			songs: new HttpSongRequestService(api),
			activityIdeas: new HttpActivityIdeaService(api),
			events: new HttpEventService(api),
			party: new HttpPartyService(api),
			tab: new HttpTabService(api)
		}
	: null;

// Party data: from the API when it's configured, otherwise in memory (the build's neutral shell comes first).
export const partyService: PartyService = shell?.party ?? live?.party ?? mock!.party;
export const participantService: ParticipantService =
	shell?.participants ?? live?.participants ?? mock!.participants;
export const joinService: JoinService = api
	? new HttpJoinService(api)
	: new InMemoryJoinService(mock!.participants);
export const eventService: EventService = shell?.events ?? live?.events ?? mock!.events;
export const gameResultService: GameResultService = live?.gameResults ?? mock!.gameResults;
export const leaderboardService: LeaderboardService = api
	? new HttpLeaderboardService(api, gameResultService)
	: new CalculatedLeaderboardService(participantService, gameResultService);
export const announcementService: AnnouncementService =
	live?.announcements ?? new InMemoryAnnouncementService();
export const infoService: InfoService =
	shell?.info ?? (api ? new HttpInfoService(api) : new InMemoryInfoService());
export const venueService: VenueService =
	shell?.venue ?? (api ? new HttpVenueService(api) : new InMemoryVenueService());

// The personal features: with the API, every change is made as the signed-in friend (the API reads who
// from the session token), and the Admin tools need the Host.
export const secretSantaService: SecretSantaService = live?.secretSanta ?? mock!.secretSanta;
export const santaSwapService: SantaSwapService =
	api && live
		? new HttpSantaSwapService(api, () => live.secretSanta.receiveRemoteChange())
		: new InMemorySantaSwapService(mock!.secretSanta);
export const wishlistService: WishlistService = api
	? new HttpWishlistService(api)
	: mock!.wishlists;
export const awardService: AwardService = api
	? new HttpAwardService(api)
	: new InMemoryAwardService();
export const potluckService: PotluckService = live?.potluck ?? mock!.potluck;
export const tabService: TabService = live?.tab ?? mock!.tab;
export const songRequestService: SongRequestService =
	live?.songs ?? new InMemorySongRequestService();
export const activityIdeaService: ActivityIdeaService =
	live?.activityIdeas ?? new InMemoryActivityIdeaService();

/**
 * With the API, the live-update connection (SignalR) that keeps open pages current: the program, results, news,
 * Secret Santa, potluck, The Tab, songs and the party's dates. The root layout starts it; it then follows sign-in
 * and sign-out by itself. Null on the mock data, where the in-memory services already tell pages about every change.
 */
export const liveUpdates: PartyLiveUpdates | null =
	configuredApiUrl && sessionTokens && live
		? new PartyLiveUpdates(
				// Loaded only when a session first connects, so the mock-data site never downloads SignalR.
				async (options) =>
					(await import('#lib/features/live/signalRConnection.ts')).createSignalRConnection(
						configuredApiUrl,
						options
					),
				sessionTokens,
				liveEventHandlers(live)
			)
		: null;

/** Your own glow colour: saved on the API (then this browser's guest list reads again), or in memory on the mock data. */
export const glowColorService: GlowColorService =
	api && live
		? new HttpGlowColorService(api, () => live.participants.receiveRemoteChange())
		: new InMemoryGlowColorService(mock!.participants);

/** The Host's invite tools: real invites and codes with the API, demo ones (any six digits work) on the mock data. */
export const adminInviteService: AdminInviteService = api
	? new HttpAdminInviteService(api)
	: new InMemoryAdminInviteService(mock!.participants);

/** The Host's friend locations: exact pins on the API, or in memory (blurred the same way) on the mock data. */
export const adminLocationService: AdminLocationService =
	api && live
		? new HttpAdminLocationService(api, () => live.participants.receiveRemoteChange())
		: new InMemoryAdminLocationService(mock!.participants);

// API only: the TV's Party Mode session. Null on the mock data.
export const displaySessionService: DisplaySessionService | null = api
	? new HttpDisplaySessionService(api)
	: null;

export const announcementSimulator = new AnnouncementSimulator(announcementService, partyClock);
