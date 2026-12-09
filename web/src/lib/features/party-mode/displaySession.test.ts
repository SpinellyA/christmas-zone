import { describe, expect, it } from 'vitest';
import { HttpJoinService, type SessionDto } from '#lib/features/join/httpJoinService.ts';
import { ViewerSession } from '#lib/features/join/viewerSession.svelte.ts';
import { HttpParticipantService } from '#lib/features/participants/httpParticipantService.ts';
import { participantDtoOf } from '#lib/features/participants/participantDtoOf.ts';
import { participantSeed } from '#lib/features/participants/participantSeed.ts';
import { createMemoryStorage } from '#lib/shared/browser/browserStorage.ts';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { fakeAnswer, fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import { SessionTokenStore } from '#lib/shared/http/sessionTokenStore.ts';
import { HttpDisplaySessionService } from './httpDisplaySessionService.ts';

const BASE = 'http://localhost:5300';
const NOW = Date.UTC(2026, 11, 26, 11, 0);
const ONE_DAY = 24 * 60 * 60 * 1000;

const andiDto = participantDtoOf(participantSeed.find((person) => person.slug === 'andi')!);
const signedInAsAndi: SessionDto = {
	accessToken: 'jwt-for-andi',
	expiresAt: new Date(NOW + 14 * ONE_DAY).toISOString(),
	viewer: andiDto,
	isHost: true
};

/** The API-mode stack on a fake API, as in apiSignIn.test.ts. */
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
	return {
		fetch,
		storage,
		sessions,
		api,
		viewerSession,
		display: new HttpDisplaySessionService(api)
	};
}

const routes = {
	'/api/session': signedInAsAndi,
	'POST /api/admin/display-session': {
		accessToken: 'jwt-for-the-tv',
		expiresAt: new Date(NOW + ONE_DAY).toISOString()
	},
	'/api/leaderboard': []
};

describe('Opening Party Mode on this screen', () => {
	it('asks for the display session as the Host', async () => {
		const { viewerSession, display, fetch } = apiMode(routes);
		await viewerSession.signIn('AndiNorth', '246810');

		const session = await display.create();

		expect(session).toEqual({
			accessToken: 'jwt-for-the-tv',
			expiresAt: NOW + ONE_DAY,
			kind: 'display'
		});
		const request = fetch.requests.find((r) => r.url.endsWith('/api/admin/display-session'))!;
		expect(request.method).toBe('POST');
		expect(request.headers).toMatchObject({ Authorization: 'Bearer jwt-for-andi' });
	});

	it('this browser stops being the Host and reads with the display token from then on', async () => {
		const { viewerSession, display, sessions, api, fetch, storage } = apiMode(routes);
		await viewerSession.signIn('AndiNorth', '246810');

		viewerSession.handOverToPartyScreen(await display.create());
		await api.getJson('/api/leaderboard');

		expect(viewerSession.viewer).toBeNull();
		expect(viewerSession.isPartyScreen).toBe(true);
		expect(storage.get('tcz.viewer')).toBeNull();
		expect(sessions.isDisplay).toBe(true);
		expect(fetch.requests.at(-1)!.headers).toMatchObject({
			Authorization: 'Bearer jwt-for-the-tv'
		});
	});

	it('the TV is still the TV after a reload, and still nobody', async () => {
		const storage = createMemoryStorage({
			'tcz.session': JSON.stringify({
				accessToken: 'jwt-for-the-tv',
				expiresAt: NOW + 1000,
				kind: 'display'
			})
		});
		const { viewerSession } = apiMode(routes, storage);

		await viewerSession.load();

		expect(viewerSession.isPartyScreen).toBe(true);
		expect(viewerSession.viewer).toBeNull();
	});

	it('when the display session runs out (401) the TV forgets it', async () => {
		const { viewerSession, display, api, sessions } = apiMode({
			...routes,
			'/api/leaderboard': fakeAnswer(401)
		});
		await viewerSession.signIn('AndiNorth', '246810');
		viewerSession.handOverToPartyScreen(await display.create());

		await expect(api.getJson('/api/leaderboard')).rejects.toThrow('401');

		expect(viewerSession.isPartyScreen).toBe(false);
		expect(sessions.accessToken).toBeNull();
	});

	it('signing in with tag + code on the TV makes it a friend again', async () => {
		const { viewerSession, display, sessions } = apiMode(routes);
		await viewerSession.signIn('AndiNorth', '246810');
		viewerSession.handOverToPartyScreen(await display.create());

		await viewerSession.signIn('AndiNorth', '246810');

		expect(viewerSession.isPartyScreen).toBe(false);
		expect(sessions.isDisplay).toBe(false);
		expect(viewerSession.viewer?.slug).toBe('andi');
	});

	it('a friend session saved before stage 3 (no kind) still counts as a friend', () => {
		const storage = createMemoryStorage({
			'tcz.session': JSON.stringify({ accessToken: 'old', expiresAt: NOW + 1000 })
		});

		expect(new SessionTokenStore(storage, () => NOW).isDisplay).toBe(false);
	});
});
