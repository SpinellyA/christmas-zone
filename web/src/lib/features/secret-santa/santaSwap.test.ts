import { describe, expect, it } from 'vitest';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
import { fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import { at } from '#lib/shared/time/partyTime.ts';
import { HttpSantaSwapService } from './httpSantaSwapService.ts';
import { InMemorySantaSwapService } from './inMemorySantaSwapService.ts';
import { InMemorySecretSantaService } from './inMemorySecretSantaService.ts';
import { canSwap } from './santaSwapRules.ts';
import { secretSantaSeed } from './secretSantaSeed.ts';

describe('canSwap', () => {
	// The ring: ... dana, toni, mika, sky, drew, faye ...
	it.each([
		['sky', 'your own match'],
		['toni', 'your Secret Santa'],
		['drew', "your match's match: they'd end up buying for each other"],
		['dana', "your Santa's Santa: the same, the other way around"],
		['mika', 'yourself'],
		['nova', 'someone outside the draw']
	])('not with %s (%s)', (slug) => {
		expect(canSwap(secretSantaSeed, 'mika', slug)).toBe(false);
	});

	it('with anyone else', () => {
		for (const slug of ['andi', 'bea', 'dex', 'faye', 'pia', 'sam', 'tala']) {
			expect(canSwap(secretSantaSeed, 'mika', slug)).toBe(true);
		}
	});
});

describe('InMemorySantaSwapService', () => {
	async function drawnSwaps() {
		const santa = new InMemorySecretSantaService(
			{
				now: () => at(2026, 12, 10, 12, 0),
				partyStartsAt: () => at(2026, 12, 26, 19, 0),
				exchangeAt: () => at(2026, 12, 26, 22, 45),
				joinedCount: async () => 12
			},
			at(2026, 12, 9, 20, 0)
		);
		return { santa, swaps: new InMemorySantaSwapService(santa) };
	}

	it('accepting exchanges the matches, and both hear who they swapped with', async () => {
		const { santa, swaps } = await drawnSwaps();
		let changes = 0;
		santa.onStateChanged(() => changes++);

		await swaps.ask('andi', 'mika');
		const [request] = (await swaps.getMine('mika')).incoming;
		await swaps.accept('mika', request.id);

		expect(request).toMatchObject({ senderSlug: 'andi', canAccept: true });
		expect(await santa.getReceiverSlug('andi')).toBe('sky');
		expect(await santa.getReceiverSlug('mika')).toBe('pia');
		expect((await swaps.getMine('andi')).swappedWithSlug).toBe('mika');
		expect((await swaps.getMine('mika')).swappedWithSlug).toBe('andi');
		expect(changes).toBe(2);
	});

	it("asking your own Santa goes out like any other, but they can't accept it", async () => {
		const { swaps } = await drawnSwaps();

		await swaps.ask('mika', 'toni');
		const [request] = (await swaps.getMine('toni')).incoming;
		const refused = await swaps.accept('toni', request.id).catch((e: unknown) => e);

		expect((await swaps.getMine('mika')).outgoing).toMatchObject({ recipientSlug: 'toni', wasDeclined: false });
		expect(request.canAccept).toBe(false);
		expect(problemMessageOf(refused)).toBe("This swap wouldn't work with the draw, so nothing changed.");
	});

	it('a no shows up without a reason, and a new draw clears everything', async () => {
		const { santa, swaps } = await drawnSwaps();

		await swaps.ask('andi', 'mika');
		await swaps.decline('mika', (await swaps.getMine('mika')).incoming[0].id);
		expect((await swaps.getMine('andi')).outgoing).toMatchObject({ recipientSlug: 'mika', wasDeclined: true });

		await santa.draw();
		expect((await swaps.getMine('andi')).outgoing).toBeNull();
	});
});

describe('HttpSantaSwapService', () => {
	it('asks, answers and cancels as the signed-in friend, and tells the pages each time', async () => {
		const fetch = fakeFetch({
			'POST /api/secret-santa/swaps': {},
			'POST /api/secret-santa/swaps/r1/accept': {},
			'POST /api/secret-santa/swaps/r1/decline': {},
			'DELETE /api/secret-santa/swaps/r1': {}
		});
		let changes = 0;
		const swaps = new HttpSantaSwapService(new ApiClient('http://localhost:5300', fetch), () => changes++);

		await swaps.ask('andi', 'mika');
		await swaps.accept('andi', 'r1');
		await swaps.decline('andi', 'r1');
		await swaps.cancel('andi', 'r1');

		expect(fetch.requests[0].body).toEqual({ recipientSlug: 'mika' });
		expect(changes).toBe(4);
	});
});