import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Announcement } from '#lib/features/announcements/announcement.ts';
import {
	HttpAnnouncementService,
	type AnnouncementDto
} from '#lib/features/announcements/httpAnnouncementService.ts';
import { HttpEventService } from '#lib/features/events/httpEventService.ts';
import { HttpGameResultService } from '#lib/features/leaderboard/httpGameResultService.ts';
import { HttpActivityIdeaService } from '#lib/features/activities/httpActivityIdeaService.ts';
import { HttpPartyService } from '#lib/features/party/httpPartyService.ts';
import { HttpParticipantService } from '#lib/features/participants/httpParticipantService.ts';
import { HttpSongRequestService } from '#lib/features/playlist/httpSongRequestService.ts';
import { HttpPotluckService } from '#lib/features/potluck/httpPotluckService.ts';
import { HttpSecretSantaService } from '#lib/features/secret-santa/httpSecretSantaService.ts';
import { HttpTabService } from '#lib/features/tab/httpTabService.ts';
import { createMemoryStorage } from '#lib/shared/browser/browserStorage.ts';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import { instantFromIso } from '#lib/shared/http/instantFromIso.ts';
import { SessionTokenStore } from '#lib/shared/http/sessionTokenStore.ts';
import { fakeLiveConnections, type FakeLiveConnection } from './fakeLiveConnection.ts';
import { liveEventHandlers, type LiveEventHandlers } from './liveEventHandlers.ts';
import { liveRetryDelay, MAX_RETRY_DELAY_MS } from './liveRetryDelay.ts';
import { PARTY_HUB_EVENTS } from './partyHubEvents.ts';
import { PartyLiveUpdates } from './partyLiveUpdates.ts';

const IN_A_DAY = Date.now() + 86_400_000;

const breakingNews: AnnouncementDto = {
	id: 'a1',
	postedAt: '2026-12-26T13:30:00+00:00',
	tag: 'Breaking',
	isPinned: false,
	title: 'Cake in five',
	body: 'Kitchen.',
	authorSlug: 'andi'
};

/** Lets queued promise callbacks (and zero-delay timers) run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Every service the live updates poke, on a fake API that also answers the Host's own post. */
function apiServices() {
	const api = new ApiClient(
		'http://localhost:5300',
		fakeFetch({ 'POST /api/admin/announcements': breakingNews })
	);
	return {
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
	};
}

const doNothing: LiveEventHandlers = {
	byEvent: {
		ResultRecorded: () => {},
		AnnouncementPosted: () => {},
		SecretSantaChanged: () => {},
		PotluckChanged: () => {},
		SongsChanged: () => {},
		ActivityIdeasChanged: () => {},
		GuestsChanged: () => {},
		ProgramChanged: () => {},
		PartyChanged: () => {},
		TabChanged: () => {}
	},
	catchUp: () => {}
};

function setUp(prepare?: (connection: FakeLiveConnection) => void) {
	const sessions = new SessionTokenStore(createMemoryStorage());
	const connections = fakeLiveConnections(prepare);
	const live = new PartyLiveUpdates(connections, sessions, doNothing);
	const signIn = (accessToken = 'mika-token', kind: 'friend' | 'display' = 'friend') =>
		sessions.save({ accessToken, expiresAt: IN_A_DAY, kind });
	return { sessions, connections, live, signIn };
}

afterEach(() => {
	vi.useRealTimers();
});

describe('PartyLiveUpdates: when to connect', () => {
	it('stays disconnected while nobody is signed in', async () => {
		const { connections, live } = setUp();

		await live.sync();

		expect(connections.made).toHaveLength(0);
		expect(live.isActive).toBe(false);
	});

	it('connects with the session token as soon as someone signs in', async () => {
		const { connections, live, signIn } = setUp();

		signIn('mika-token');
		await settle();

		expect(connections.made).toHaveLength(1);
		expect(connections.made[0].isStarted).toBe(true);
		expect(connections.made[0].options.accessToken()).toBe('mika-token');
		expect(live.isActive).toBe(true);
	});

	it('connects once, however often it is asked', async () => {
		const { connections, live, signIn } = setUp();
		signIn();

		await Promise.all([live.sync(), live.sync()]);
		await settle();

		expect(connections.made).toHaveLength(1);
	});

	it('disconnects on sign-out', async () => {
		const { connections, live, signIn, sessions } = setUp();
		signIn();
		await settle();

		sessions.clear();
		await settle();

		expect(connections.made[0].isStopped).toBe(true);
		expect(live.isActive).toBe(false);
	});

	it('reconnects as the TV when the Host hands the screen to Party Mode', async () => {
		const { connections, signIn } = setUp();
		signIn('andi-token');
		await settle();

		signIn('display-token', 'display');
		await settle();

		expect(connections.made[0].isStopped).toBe(true);
		expect(connections.made[1].isStarted).toBe(true);
		expect(connections.made[1].options.accessToken()).toBe('display-token');
	});
});

describe('PartyLiveUpdates: when the API says no, or is away', () => {
	it('a 401 forgets the session (which signs this device out) and stops', async () => {
		const { connections, live, signIn, sessions } = setUp();
		let signedOut = false;
		sessions.onRejected(() => (signedOut = true));
		signIn();
		await settle();

		connections.made[0].options.onUnauthorized();
		await settle();

		expect(signedOut).toBe(true);
		expect(sessions.accessToken).toBeNull();
		expect(connections.made[0].isStopped).toBe(true);
		expect(connections.made[0].options.retryDelay(1)).toBeNull(); // no more reconnecting
		expect(live.isActive).toBe(false);
	});

	it('keeps trying to connect, waiting longer each time', async () => {
		vi.useFakeTimers();
		const { connections, signIn } = setUp((connection) => (connection.failToStart = true));
		signIn();
		await vi.advanceTimersByTimeAsync(0);
		expect(connections.made).toHaveLength(1);

		await vi.advanceTimersByTimeAsync(liveRetryDelay(1) - 1);
		expect(connections.made).toHaveLength(1); // still waiting
		await vi.advanceTimersByTimeAsync(1);
		expect(connections.made).toHaveLength(2);
		await vi.advanceTimersByTimeAsync(liveRetryDelay(2));
		expect(connections.made).toHaveLength(3);
	});

	it('starts again when the connection gives up, but not after a sign-out', async () => {
		vi.useFakeTimers();
		const { connections, signIn, sessions } = setUp();
		signIn();
		await vi.advanceTimersByTimeAsync(0);

		connections.made[0].closeForGood();
		await vi.advanceTimersByTimeAsync(MAX_RETRY_DELAY_MS);
		expect(connections.made).toHaveLength(2);

		sessions.clear();
		await vi.advanceTimersByTimeAsync(MAX_RETRY_DELAY_MS * 2);
		expect(connections.made).toHaveLength(2);
	});

	it('waits 0, 2, 4, 8, 16 seconds, then every 30', () => {
		expect([0, 1, 2, 3, 4, 5, 9].map(liveRetryDelay)).toEqual([
			0, 2_000, 4_000, 8_000, 16_000, 30_000, 30_000
		]);
	});
});

describe('liveEventHandlers: each hub message fires the hook its pages listen to', () => {
	async function connectedTo(services: ReturnType<typeof apiServices>) {
		const sessions = new SessionTokenStore(createMemoryStorage());
		const connections = fakeLiveConnections();
		new PartyLiveUpdates(connections, sessions, liveEventHandlers(services));
		sessions.save({ accessToken: 'mika-token', expiresAt: IN_A_DAY, kind: 'friend' });
		await settle();
		return connections.made[0];
	}

	it('a recorded result tells the leaderboard, program and TV to read the board again', async () => {
		const services = apiServices();
		const hub = await connectedTo(services);
		let changed = 0;
		services.gameResults.onResultsChanged(() => changed++);

		hub.emit(PARTY_HUB_EVENTS.resultRecorded, { gameSlug: 'snowball-toss' });

		expect(changed).toBe(1);
	});

	it('a new announcement is raised as the post itself, once', async () => {
		const services = apiServices();
		const hub = await connectedTo(services);
		const received: Announcement[] = [];
		services.announcements.onPosted((announcement) => received.push(announcement));

		hub.emit(PARTY_HUB_EVENTS.announcementPosted, breakingNews);
		hub.emit(PARTY_HUB_EVENTS.announcementPosted, breakingNews);

		expect(received).toEqual([{ ...breakingNews, postedAt: instantFromIso(breakingNews.postedAt) }]);
	});

	it("the Host's own post isn't announced twice when the server echoes it back", async () => {
		const services = apiServices();
		const hub = await connectedTo(services);
		let raised = 0;
		services.announcements.onPosted(() => raised++);

		await services.announcements.post({
			...breakingNews,
			postedAt: instantFromIso(breakingNews.postedAt)
		});
		hub.emit(PARTY_HUB_EVENTS.announcementPosted, breakingNews);

		expect(raised).toBe(1);
	});

	it('Secret Santa, potluck and song changes each fire their own hook', async () => {
		const services = apiServices();
		const hub = await connectedTo(services);
		const fired: string[] = [];
		services.secretSanta.onStateChanged(() => fired.push('santa'));
		services.potluck.onSeatsChanged(() => fired.push('potluck'));
		services.songs.onQueueChanged(() => fired.push('songs'));
		services.activityIdeas.onPoolChanged(() => fired.push('ideas'));

		hub.emit(PARTY_HUB_EVENTS.secretSantaChanged);
		hub.emit(PARTY_HUB_EVENTS.potluckChanged, { slotId: 's1' });
		hub.emit(PARTY_HUB_EVENTS.songsChanged, { songId: 'x' });
		hub.emit(PARTY_HUB_EVENTS.activityIdeasChanged);

		expect(fired).toEqual(['santa', 'potluck', 'songs', 'ideas']);
	});

	it('someone joining (GuestsChanged) tells the guest list, crew, Admin and TV wall to read the list again', async () => {
		const services = apiServices();
		const hub = await connectedTo(services);
		let changed = 0;
		services.participants.onChanged(() => changed++);

		hub.emit(PARTY_HUB_EVENTS.guestsChanged, { slug: 'kai' });

		expect(changed).toBe(1);
	});

	it('after a dropped connection comes back, pages catch up on everything but news pop-ups', async () => {
		const services = apiServices();
		const hub = await connectedTo(services);
		const fired: string[] = [];
		services.gameResults.onResultsChanged(() => fired.push('results'));
		services.announcements.onPosted(() => fired.push('news'));
		services.secretSanta.onStateChanged(() => fired.push('santa'));
		services.potluck.onSeatsChanged(() => fired.push('potluck'));
		services.songs.onQueueChanged(() => fired.push('songs'));
		services.activityIdeas.onPoolChanged(() => fired.push('ideas'));
		services.participants.onChanged(() => fired.push('guests'));
		services.events.onChanged(() => fired.push('program'));
		services.party.onChanged(() => fired.push('party'));
		services.tab.onChanged(() => fired.push('tab'));

		hub.reconnect();

		expect([...new Set(fired)].sort()).toEqual([
			'guests',
			'ideas',
			'party',
			'potluck',
			'program',
			'results',
			'santa',
			'songs',
			'tab'
		]);
	});

	it('the program, the party and the tab each tell their pages to read again', async () => {
		const services = apiServices();
		const hub = await connectedTo(services);
		const fired: string[] = [];
		services.events.onChanged(() => fired.push('program'));
		services.party.onChanged(() => fired.push('party'));
		services.tab.onChanged(() => fired.push('tab'));
		services.gameResults.onResultsChanged(() => fired.push('results'));

		hub.emit(PARTY_HUB_EVENTS.programChanged, { slug: 'tekken-tournament' });
		hub.emit(PARTY_HUB_EVENTS.partyChanged);
		hub.emit(PARTY_HUB_EVENTS.tabChanged);
		hub.emit(PARTY_HUB_EVENTS.resultRecorded, { gameSlug: 'tekken-tournament' });

		// A moved party moves every event too; a podium shows on the event as well as the leaderboard.
		expect(fired).toEqual(['program', 'party', 'program', 'tab', 'results', 'program']);
	});
});
