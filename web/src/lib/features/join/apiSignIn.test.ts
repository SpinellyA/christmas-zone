import { describe, expect, it } from 'vitest';
import {
	HttpParticipantService,
	type ParticipantDto
} from '#lib/features/participants/httpParticipantService.ts';
import { createMemoryStorage } from '#lib/shared/browser/browserStorage.ts';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { ApiProblem } from '#lib/shared/http/apiProblem.ts';
import { fakeAnswer, fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import { SessionTokenStore } from '#lib/shared/http/sessionTokenStore.ts';
import { HttpJoinService, type SessionDto } from './httpJoinService.ts';
import { ViewerSession } from './viewerSession.svelte.ts';

const BASE = 'http://localhost:5300';
const NOW = Date.UTC(2026, 11, 6, 12, 0);
const TWO_WEEKS = 14 * 24 * 60 * 60 * 1000;

const mikaDto: ParticipantDto = {
	slug: 'mika',
	tag: 'Mika',
	fullName: 'Mock Mika',
	photoUrl: '/api/participants/mika/photo?v=abc',
	status: 'Joined',
	joinedAt: '2026-12-06T12:00:00+00:00',
	color: '#33d6f0'
};

function sessionFor(viewer: ParticipantDto, isHost: boolean): SessionDto {
	return {
		accessToken: `jwt-for-${viewer.slug}`,
		expiresAt: new Date(NOW + TWO_WEEKS).toISOString(),
		viewer,
		isHost
	};
}

const signedInAsMika = sessionFor(mikaDto, false);

/** The whole API-mode stack (storage, token store, client, services, session) on a fake API. */
function apiMode(routes: Record<string, unknown>, storage = createMemoryStorage()) {
	const fetch = fakeFetch(routes);
	const sessions = new SessionTokenStore(storage, () => NOW);
	const api = new ApiClient(BASE, fetch, sessions);
	const viewerSession = new ViewerSession(
		storage,
		new HttpParticipantService(api),
		new HttpJoinService(api),
		sessions
	);
	return { fetch, storage, sessions, api, viewerSession, join: new HttpJoinService(api) };
}

describe('HttpJoinService: the invite page', () => {
	it('greets the owner of a link from GET /api/invites/{token}, with their photo on the API', async () => {
		const { join } = apiMode({
			'/api/invites/k7m2': { tag: 'Mika', photoUrl: '/api/participants/mika/photo?v=abc', status: 'Invited' }
		});

		expect(await join.getInvitation('k7m2')).toEqual({
			tag: 'Mika',
			photoUrl: `${BASE}/api/participants/mika/photo?v=abc`,
			status: 'Invited'
		});
	});

	it('an unknown link is nobody (404); too many lookups (429) is a problem, not "nobody"', async () => {
		const { join } = apiMode({ '/api/invites/busy': fakeAnswer(429) });

		expect(await join.getInvitation('not-a-real-link')).toBeNull();
		await expect(join.getInvitation('busy')).rejects.toBeInstanceOf(ApiProblem);
	});

	it('joins by posting just the code to /api/invites/{token}/join', async () => {
		const { join, fetch } = apiMode({ 'POST /api/invites/k7m2/join': signedInAsMika });

		const result = await join.joinWithCode('k7m2', '004213');

		expect(fetch.requests[0]).toMatchObject({
			url: `${BASE}/api/invites/k7m2/join`,
			method: 'POST',
			body: { code: '004213' }
		});
		expect(result).toMatchObject({
			outcome: 'signed-in',
			isHost: false,
			viewer: { slug: 'mika', photoUrl: `${BASE}/api/participants/mika/photo?v=abc` },
			session: { accessToken: 'jwt-for-mika', expiresAt: NOW + TWO_WEEKS }
		});
	});

	it('a wrong code is 401, a lockout is 429 with its wait, and a dead link is 404', async () => {
		const { join } = apiMode({
			'POST /api/invites/wrong/join': fakeAnswer(401),
			'POST /api/invites/locked/join': fakeAnswer(429, null, { 'Retry-After': '840' })
		});

		expect(await join.joinWithCode('wrong', '000000')).toEqual({ outcome: 'wrong-code' });
		expect(await join.joinWithCode('locked', '000000')).toEqual({
			outcome: 'locked-out',
			retryAfterSeconds: 840
		});
		expect(await join.joinWithCode('gone', '000000')).toEqual({ outcome: 'unknown-invite' });
	});
});

describe('HttpJoinService: signing back in with tag + code', () => {
	it('posts the tag (trimmed) and code to /api/session', async () => {
		const { join, fetch } = apiMode({ 'POST /api/session': signedInAsMika });

		const result = await join.signIn('  Mika ', '246810');

		expect(fetch.requests[0].body).toEqual({ tag: 'Mika', code: '246810' });
		expect(result.outcome).toBe('signed-in');
	});

	it('a 429 without Retry-After still locks out, with no wait to show', async () => {
		const { join } = apiMode({ 'POST /api/session': fakeAnswer(429) });

		expect(await join.signIn('Mika', '000000')).toEqual({
			outcome: 'locked-out',
			retryAfterSeconds: null
		});
	});

	it('a wrong code does not count as a lost session', async () => {
		const { join, sessions } = apiMode({ 'POST /api/session': fakeAnswer(401) });
		let rejected = false;
		sessions.onRejected(() => (rejected = true));

		await join.signIn('Mika', '000000');

		expect(rejected).toBe(false);
	});
});

describe('Signing in against the API', () => {
	it('keeps the session token and the viewer after the right code', async () => {
		const { viewerSession, sessions, storage } = apiMode({
			'POST /api/invites/k7m2/join': signedInAsMika
		});

		const result = await viewerSession.join('k7m2', '246810');

		expect(result.outcome).toBe('signed-in');
		expect(viewerSession.viewer?.slug).toBe('mika');
		expect(viewerSession.isHost).toBe(false);
		expect(sessions.accessToken).toBe('jwt-for-mika');
		expect(storage.get('tcz.viewer')).toBe('mika');
	});

	it('remembers that the Host is the Host, across a reload', async () => {
		const hostDto: ParticipantDto = { ...mikaDto, slug: 'devhost', tag: 'DevHost' };
		const first = apiMode({
			'POST /api/session': sessionFor(hostDto, true),
			'/api/participants/devhost': hostDto
		});

		await first.viewerSession.signIn('DevHost', '123456');
		const reloaded = apiMode({ '/api/participants/devhost': hostDto }, first.storage);
		await reloaded.viewerSession.load();

		expect(first.viewerSession.isHost).toBe(true);
		expect(reloaded.viewerSession.isHost).toBe(true);
	});

	it('keeps nothing after a wrong code', async () => {
		const { viewerSession, sessions } = apiMode({ 'POST /api/session': fakeAnswer(401) });

		const result = await viewerSession.signIn('Mika', '000000');

		expect(result.outcome).toBe('wrong-code');
		expect(viewerSession.viewer).toBeNull();
		expect(sessions.accessToken).toBeNull();
	});

	it('sends "Authorization: Bearer <token>" on every read once signed in', async () => {
		const { viewerSession, api, fetch } = apiMode({
			'POST /api/session': signedInAsMika,
			'/api/leaderboard': []
		});

		await api.getJson('/api/leaderboard');
		await viewerSession.signIn('Mika', '246810');
		await api.getJson('/api/leaderboard');

		const reads = fetch.requests.filter((request) => request.method === 'GET');
		expect(reads[0].headers).not.toHaveProperty('Authorization');
		expect(reads[1].headers).toMatchObject({ Authorization: 'Bearer jwt-for-mika' });
	});

	it('a 401 on a read clears the session and the viewer, and tells listeners', async () => {
		const { viewerSession, api, sessions, storage } = apiMode({
			'POST /api/session': signedInAsMika,
			'/api/leaderboard': fakeAnswer(401)
		});
		let rejected = false;
		sessions.onRejected(() => (rejected = true));
		await viewerSession.signIn('Mika', '246810');

		await expect(api.getJson('/api/leaderboard')).rejects.toThrow('401');

		expect(rejected).toBe(true);
		expect(sessions.accessToken).toBeNull();
		expect(viewerSession.viewer).toBeNull();
		expect(storage.get('tcz.viewer')).toBeNull();
		expect(storage.get('tcz.session')).toBeNull();
	});

	it('restores the viewer on reload while the token is still valid', async () => {
		const storage = createMemoryStorage({
			'tcz.viewer': 'mika',
			'tcz.session': JSON.stringify({ accessToken: 'jwt-for-mika', expiresAt: NOW + 1000 })
		});
		const { viewerSession } = apiMode({ '/api/participants/mika': mikaDto }, storage);

		await viewerSession.load();

		expect(viewerSession.viewer?.slug).toBe('mika');
		expect(viewerSession.isHost).toBe(false);
	});

	it('forgets the viewer on reload once the token has expired', async () => {
		const storage = createMemoryStorage({
			'tcz.viewer': 'mika',
			'tcz.session': JSON.stringify({ accessToken: 'jwt-for-mika', expiresAt: NOW - 1000 })
		});
		const { viewerSession } = apiMode({ '/api/participants/mika': mikaDto }, storage);

		await viewerSession.load();

		expect(viewerSession.viewer).toBeNull();
		expect(storage.get('tcz.viewer')).toBeNull();
	});

	it('a saved viewer without any token (the old demo sign-in) is not signed in', async () => {
		const storage = createMemoryStorage({ 'tcz.viewer': 'andi' });
		const { viewerSession } = apiMode({}, storage);

		await viewerSession.load();

		expect(viewerSession.viewer).toBeNull();
	});

	it('signing out forgets the token too', async () => {
		const { viewerSession, sessions } = apiMode({ 'POST /api/session': signedInAsMika });
		await viewerSession.signIn('Mika', '246810');

		await viewerSession.signOut();

		expect(sessions.accessToken).toBeNull();
		expect(viewerSession.viewer).toBeNull();
		expect(viewerSession.isHost).toBe(false);
	});
});
