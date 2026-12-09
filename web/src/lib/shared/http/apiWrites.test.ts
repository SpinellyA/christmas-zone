import { describe, expect, it } from 'vitest';
import { createMemoryStorage } from '#lib/shared/browser/browserStorage.ts';
import { ApiClient } from './apiClient.ts';
import { ApiProblem, problemMessageOf } from './apiProblem.ts';
import { fakeAnswer, fakeFetch } from './fakeFetch.ts';
import { SessionTokenStore } from './sessionTokenStore.ts';

const BASE = 'http://localhost:5300';
const NOW = Date.UTC(2026, 11, 1, 12, 0);

function signedIn(routes: Record<string, unknown>) {
	const fetch = fakeFetch(routes);
	const sessions = new SessionTokenStore(createMemoryStorage(), () => NOW);
	sessions.save({ accessToken: 'jwt-for-mika', expiresAt: NOW + 60_000 });
	return { fetch, sessions, api: new ApiClient(BASE, fetch, sessions) };
}

describe('ApiClient writes', () => {
	it('sends JSON with the session token and returns the answer', async () => {
		const { api, fetch } = signedIn({ 'POST /api/songs': fakeAnswer(201, { id: 'new' }) });

		const answer = await api.sendJson<{ id: string }>('POST', '/api/songs', {
			title: 'Let It Snow'
		});

		expect(answer).toEqual({ id: 'new' });
		expect(fetch.requests[0]).toMatchObject({
			url: `${BASE}/api/songs`,
			method: 'POST',
			headers: { Authorization: 'Bearer jwt-for-mika', 'Content-Type': 'application/json' },
			body: { title: 'Let It Snow' }
		});
	});

	it('sends no body (and no content type) when there is nothing to send, and reads 204 as nothing', async () => {
		const { api, fetch } = signedIn({ 'DELETE /api/my/wishlist/abc': fakeAnswer(204) });

		const answer = await api.sendJson('DELETE', '/api/my/wishlist/abc');

		expect(answer).toBeUndefined();
		expect(fetch.requests[0].headers).not.toHaveProperty('Content-Type');
		expect(fetch.requests[0].body).toBeNull();
	});

	it('turns a refusal into an ApiProblem carrying the API message', async () => {
		const { api } = signedIn({
			'POST /api/my/wishlist': fakeAnswer(409, {
				statusCode: 409,
				message: 'One or more errors occurred!',
				errors: { generalErrors: ['Wishlists are locked. No more edits; happy shopping.'] }
			})
		});

		const error = await api.sendJson('POST', '/api/my/wishlist', { title: 'Late' }).catch((e) => e);

		expect(error).toBeInstanceOf(ApiProblem);
		expect((error as ApiProblem).status).toBe(409);
		expect(problemMessageOf(error)).toBe('Wishlists are locked. No more edits; happy shopping.');
	});

	it('a 401 on a write means the session is gone, as on a read', async () => {
		const { api, sessions } = signedIn({ 'POST /api/songs': fakeAnswer(401) });
		let rejected = false;
		sessions.onRejected(() => (rejected = true));

		await expect(api.sendJson('POST', '/api/songs', {})).rejects.toBeInstanceOf(ApiProblem);

		expect(rejected).toBe(true);
		expect(sessions.accessToken).toBeNull();
	});
});

describe('problemMessageOf', () => {
	it.each([
		[400, "That didn't look right. Check it and try again."],
		[403, "That's not yours to change."],
		[404, "That's not there any more. Refresh and try again."],
		[409, 'Someone got there first. Refresh and try again.'],
		[500, "The party server didn't answer. Try again in a moment."]
	])('says something plain for a bare %i', (status, message) => {
		expect(problemMessageOf(new ApiProblem(status, [], 'test'))).toBe(message);
	});

	it('blames the connection when the API could not be reached at all', () => {
		expect(problemMessageOf(new TypeError('Failed to fetch'))).toBe(
			"Couldn't reach the party server. Check your connection and try again."
		);
	});
});
