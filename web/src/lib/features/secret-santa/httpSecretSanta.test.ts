import { describe, expect, it } from 'vitest';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
import { fakeAnswer, fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import { HttpSecretSantaService } from './httpSecretSantaService.ts';
import { HttpWishlistService, type WishlistItemDto } from './httpWishlistService.ts';

const BASE = 'http://localhost:5300';
const api = (routes: Record<string, unknown>) => {
	const fetch = fakeFetch(routes);
	return { fetch, client: new ApiClient(BASE, fetch) };
};

describe('HttpSecretSantaService', () => {
	it('reads the state, and your own match from the session (whatever slug the page passes)', async () => {
		const { client, fetch } = api({
			'/api/secret-santa/state': {
				state: 'Drawn',
				drawAt: '2026-12-09T12:00:00+00:00',
				drawBlockedReason: null,
				wishlistsLocked: true
			},
			'/api/secret-santa/match': { receiverSlug: 'sky' }
		});
		const service = new HttpSecretSantaService(client);

		expect(await service.getState()).toBe('Drawn');
		expect(await service.getReceiverSlug('mika')).toBe('sky');
		expect(fetch.requestedUrls).toContain(`${BASE}/api/secret-santa/match`);
	});

	it('before the draw there is no match, and before the reveal no ring', async () => {
		const { client } = api({
			'/api/secret-santa/match': fakeAnswer(404),
			'/api/secret-santa/ring': fakeAnswer(404)
		});
		const service = new HttpSecretSantaService(client);

		expect(await service.getReceiverSlug('mika')).toBeNull();
		expect(await service.getPairings()).toEqual([]);
	});

	it('the Host moves the state along and runs the draw, and pages hear about both', async () => {
		const { client, fetch } = api({
			'PUT /api/admin/secret-santa/state': { state: 'Revealed' },
			'POST /api/admin/secret-santa/draw': { state: 'Drawn' }
		});
		const service = new HttpSecretSantaService(client);
		let changes = 0;
		service.onStateChanged(() => changes++);

		await service.setState('Revealed');
		await service.draw();

		expect(fetch.requests.map((r) => [r.method, new URL(r.url).pathname, r.body])).toEqual([
			['PUT', '/api/admin/secret-santa/state', { state: 'Revealed' }],
			['POST', '/api/admin/secret-santa/draw', null]
		]);
		expect(changes).toBe(2);
	});

	it('reads the status: the draw date, why it is held up, and whether wishlists are locked', async () => {
		const { client } = api({
			'/api/secret-santa/state': {
				state: 'NotDrawn',
				drawAt: '2026-12-09T12:00:00+00:00',
				drawBlockedReason: 'The draw date has passed, but the draw needs at least 3 people who have joined. It runs as soon as there are 3.',
				wishlistsLocked: false
			}
		});

		const status = await new HttpSecretSantaService(client).getStatus();

		expect(status).toMatchObject({ state: 'NotDrawn', drawAt: Date.UTC(2026, 11, 9, 12), wishlistsLocked: false });
		expect(status.drawBlockedReason).toMatch(/at least 3/);
	});

	it('the Host sets the draw date (UTC text); a date after the start is refused in the API words', async () => {
		const answer = { state: 'NotDrawn', drawAt: '2026-12-20T12:00:00+00:00', drawBlockedReason: null, wishlistsLocked: false };
		const { client, fetch } = api({ 'PUT /api/admin/secret-santa/draw-date': answer });
		const service = new HttpSecretSantaService(client);
		let changes = 0;
		service.onStateChanged(() => changes++);

		const status = await service.setDrawDate(Date.UTC(2026, 11, 20, 12));
		const refused = await new HttpSecretSantaService(
			api({
				'PUT /api/admin/secret-santa/draw-date': fakeAnswer(400, {
					errors: { generalErrors: ['The draw has to happen before the party starts.'] }
				})
			}).client
		)
			.setDrawDate(0)
			.catch((e: unknown) => e);

		expect(fetch.requests[0].body).toEqual({ drawAt: '2026-12-20T12:00:00.000Z' });
		expect(status.drawAt).toBe(Date.UTC(2026, 11, 20, 12));
		expect(changes).toBe(1);
		expect(problemMessageOf(refused)).toBe('The draw has to happen before the party starts.');
	});

	it('a redraw after the reveal is a 409 with the reason', async () => {
		const message = 'The circle is already revealed. Set it back to Drawn before drawing again.';
		const { client } = api({
			'POST /api/admin/secret-santa/draw': fakeAnswer(409, { errors: { generalErrors: [message] } })
		});

		const error = await new HttpSecretSantaService(client).draw().catch((e: unknown) => e);

		expect(problemMessageOf(error)).toBe(message);
	});

	it('a refused state change throws and tells nobody', async () => {
		const { client } = api({ 'PUT /api/admin/secret-santa/state': fakeAnswer(409) });
		const service = new HttpSecretSantaService(client);
		let changed = false;
		service.onStateChanged(() => (changed = true));

		await expect(service.setState('Drawn')).rejects.toThrow('409');
		expect(changed).toBe(false);
	});
});

describe('HttpWishlistService', () => {
	const skysList: WishlistItemDto[] = [
		{
			id: 'socks',
			title: 'Fuzzy winter socks',
			note: 'The thicker the better',
			priceHint: '~₱300'
		},
		{ id: 'cocoa', title: 'Hot chocolate sampler', note: null, priceHint: null }
	];

	it('reads a wishlist, leaving empty optional fields off', async () => {
		const { client } = api({ '/api/wishlists/sky': skysList });

		const items = await new HttpWishlistService(client).get('sky');

		expect(items[0]).toEqual({
			id: 'socks',
			title: 'Fuzzy winter socks',
			note: 'The thicker the better',
			priceHint: '~₱300'
		});
		expect(items[1]).toEqual({ id: 'cocoa', title: 'Hot chocolate sampler' });
	});

	it('adds, edits and removes on your own list only (/api/my/wishlist)', async () => {
		const { client, fetch } = api({
			'POST /api/my/wishlist': fakeAnswer(201, skysList[0]),
			'PUT /api/my/wishlist/globe': skysList[0],
			'DELETE /api/my/wishlist/globe': fakeAnswer(204)
		});
		const service = new HttpWishlistService(client);
		const globe = { id: 'globe', title: 'Snow globe', priceHint: '~₱250' };

		await service.add('somebody-else', globe);
		await service.update('somebody-else', { ...globe, title: 'Big snow globe' });
		await service.remove('somebody-else', 'globe');

		expect(fetch.requests.map((r) => [r.method, new URL(r.url).pathname, r.body])).toEqual([
			['POST', '/api/my/wishlist', { title: 'Snow globe', note: null, priceHint: '~₱250' }],
			[
				'PUT',
				'/api/my/wishlist/globe',
				{ title: 'Big snow globe', note: null, priceHint: '~₱250' }
			],
			['DELETE', '/api/my/wishlist/globe', null]
		]);
	});
});
