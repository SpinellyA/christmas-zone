import { describe, expect, it } from 'vitest';
import { HttpAwardService, type AwardsDto } from '#lib/features/awards/httpAwardService.ts';
import { areWinnersKnown } from '#lib/features/awards/awardsSeal.ts';
import {
	HttpSongRequestService,
	type SongRequestDto
} from '#lib/features/playlist/httpSongRequestService.ts';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
import { fakeAnswer, fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import { HttpPotluckService } from './httpPotluckService.ts';

const BASE = 'http://localhost:5300';
const api = (routes: Record<string, unknown>) => {
	const fetch = fakeFetch(routes);
	return { fetch, client: new ApiClient(BASE, fetch) };
};
const calls = (fetch: ReturnType<typeof fakeFetch>) =>
	fetch.requests.map((r) => [r.method, new URL(r.url).pathname, r.body]);

describe('HttpPotluckService', () => {
	const lechon = {
		id: 'lechon',
		category: 'Mains',
		label: 'Lechon belly',
		price: 2800,
		openedBySlug: 'andi',
		claimedBySlug: null,
		waived: false
	};
	const mika = { slug: 'mika', isHost: false };

	it('reads the seats, opens one, claims, changes, releases and removes as whoever is signed in', async () => {
		const { client, fetch } = api({
			'/api/potluck': [lechon],
			'POST /api/potluck/seats': fakeAnswer(201, { ...lechon, id: 'ice', label: 'Ice, 4 bags' }),
			'POST /api/potluck/seats/lechon/claim': { ...lechon, claimedBySlug: 'mika' },
			'PUT /api/potluck/seats/lechon/claim': { ...lechon, claimedBySlug: 'mika', waived: true },
			'DELETE /api/potluck/seats/lechon/claim': lechon,
			'DELETE /api/potluck/seats/ice': fakeAnswer(204)
		});
		const service = new HttpPotluckService(client);

		expect(await service.getSeats()).toEqual([lechon]);
		await service.openSeat({ category: 'Ice & Utilities', label: 'Ice, 4 bags', price: 400 }, mika);
		await service.claim('lechon', { waive: false, price: 3000 }, mika);
		await service.updateClaim('lechon', { waive: true, price: null }, mika);
		await service.release('lechon', mika);
		await service.remove('ice', mika);

		expect(calls(fetch).slice(1)).toEqual([
			['POST', '/api/potluck/seats', { category: 'Ice & Utilities', label: 'Ice, 4 bags', price: 400 }],
			['POST', '/api/potluck/seats/lechon/claim', { waive: false, price: 3000 }],
			['PUT', '/api/potluck/seats/lechon/claim', { waive: true, price: null }],
			['DELETE', '/api/potluck/seats/lechon/claim', null],
			['DELETE', '/api/potluck/seats/ice', null]
		]);
	});

	it('an empty-body DELETE goes without a JSON content type (the API answers 400 otherwise)', async () => {
		const { client, fetch } = api({
			'DELETE /api/potluck/seats/lechon/claim': lechon,
			'DELETE /api/potluck/seats/lechon': fakeAnswer(204)
		});
		const service = new HttpPotluckService(client);

		await service.release('lechon', mika);
		await service.remove('lechon', mika);

		for (const request of fetch.requests) {
			expect(request.headers).not.toHaveProperty('Content-Type');
		}
	});

	it('a seat someone else just took, or a locked tab, is a refusal in the API words', async () => {
		const { client } = api({
			'POST /api/potluck/seats/lechon/claim': fakeAnswer(409, {
				errors: { generalErrors: ['Someone just claimed that seat. Pick another one.'] }
			})
		});

		const error = await new HttpPotluckService(client)
			.claim('lechon', { waive: false, price: null }, mika)
			.catch((e: unknown) => e);

		expect(problemMessageOf(error)).toBe('Someone just claimed that seat. Pick another one.');
	});

	it('writes tell the page to read the table again', async () => {
		const { client } = api({ 'POST /api/potluck/seats/lechon/claim': lechon });
		const service = new HttpPotluckService(client);
		let changed = 0;
		service.onSeatsChanged(() => changed++);

		await service.claim('lechon', { waive: true, price: null }, mika);
		service.receiveRemoteChange();

		expect(changed).toBe(2);
	});
});
describe('HttpSongRequestService', () => {
	const deckTheHalls: SongRequestDto = {
		id: 'deck',
		title: 'Deck the Halls',
		artist: 'Traditional',
		requestedBySlug: 'tala',
		voterSlugs: ['tala', 'sky'],
		isPlayed: false
	};

	it('reads the queue with the voters as a set', async () => {
		const { client } = api({ '/api/songs': [deckTheHalls] });

		const [song] = await new HttpSongRequestService(client).getQueue();

		expect(song.voterSlugs).toEqual(new Set(['tala', 'sky']));
	});

	it('a heart goes on with PUT, or comes off with DELETE if it was already yours', async () => {
		const { client, fetch } = api({
			'/api/songs': [deckTheHalls],
			'PUT /api/songs/deck/vote': deckTheHalls,
			'DELETE /api/songs/deck/vote': deckTheHalls
		});
		const service = new HttpSongRequestService(client);

		await service.toggleVote('deck', 'mika');
		await service.toggleVote('deck', 'sky');

		const writes = calls(fetch).filter(([method]) => method !== 'GET');
		expect(writes).toEqual([
			['PUT', '/api/songs/deck/vote', null],
			['DELETE', '/api/songs/deck/vote', null]
		]);
	});

	it('requests a song (trimmed) and marks one played', async () => {
		const { client, fetch } = api({
			'POST /api/songs': fakeAnswer(201, deckTheHalls),
			'POST /api/songs/deck/played': deckTheHalls
		});
		const service = new HttpSongRequestService(client);

		await service.request(' Let It Snow ', ' Traditional ', 'mika');
		await service.markPlayed('deck');

		expect(calls(fetch)).toEqual([
			['POST', '/api/songs', { title: 'Let It Snow', artist: 'Traditional' }],
			['POST', '/api/songs/deck/played', null]
		]);
	});
});

describe('HttpAwardService', () => {
	it('while sealed the awards come with names only, so the winners are not known yet', async () => {
		const sealed: AwardsDto = {
			isSealed: true,
			revealAt: '2026-12-26T15:30:00+00:00',
			awards: [{ name: 'Most Festive Sweater', description: null, winnerSlug: null }]
		};
		const { client } = api({ '/api/awards': sealed });

		const awards = await new HttpAwardService(client).getAwards();

		expect(awards).toEqual([{ name: 'Most Festive Sweater' }]);
		expect(areWinnersKnown(awards)).toBe(false);
	});

	it('after the reveal the winners arrive', async () => {
		const unsealed: AwardsDto = {
			isSealed: false,
			revealAt: '2026-12-26T15:30:00+00:00',
			awards: [{ name: 'Snowball MVP', description: 'Five throws.', winnerSlug: 'sam' }]
		};
		const { client } = api({ '/api/awards': unsealed });

		const awards = await new HttpAwardService(client).getAwards();

		expect(awards).toEqual([
			{ name: 'Snowball MVP', description: 'Five throws.', winnerSlug: 'sam' }
		]);
		expect(areWinnersKnown(awards)).toBe(true);
	});
});
