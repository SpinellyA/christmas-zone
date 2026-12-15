import { describe, expect, it } from 'vitest';
import { hasJoined } from '#lib/features/participants/participant.ts';
import { participantSeed } from '#lib/features/participants/participantSeed.ts';
import { InMemorySecretSantaService } from './inMemorySecretSantaService.ts';
import { InMemoryWishlistService } from './inMemoryWishlistService.ts';
import type { SantaPairing } from './santaPairing.ts';
import {
	everyoneGivesOnce,
	everyoneReceivesOnce,
	giftLoops,
	isValidDraw,
	nobodyDrawsThemselves
} from './secretSantaPairingRules.ts';
import { secretSantaSeed } from './secretSantaSeed.ts';
import type { WishlistItem } from './wishlistItem.ts';
import { at } from '#lib/shared/time/partyTime.ts';
import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';

/** The draw is one ring through everyone who has joined (the invited aren't in it). */
const everyoneSlugs = participantSeed.filter(hasJoined).map((p) => p.slug);
const pair = (giverSlug: string, receiverSlug: string): SantaPairing => ({
	giverSlug,
	receiverSlug
});
const hasPair = (pairings: readonly SantaPairing[], giver: string, receiver: string) =>
	pairings.some((p) => p.giverSlug === giver && p.receiverSlug === receiver);

describe('InMemorySecretSantaService: on the API schedule', () => {
	const drawAt = at(2026, 12, 9, 20, 0);
	function santa(now: number, joined = 12) {
		let clock = now;
		const service = new InMemorySecretSantaService(
			{
				now: () => clock,
				partyStartsAt: () => at(2026, 12, 26, 19, 0),
				exchangeAt: () => at(2026, 12, 26, 22, 45),
				joinedCount: async () => joined
			},
			drawAt
		);
		return { service, setNow: (value: number) => (clock = value) };
	}

	it('before the draw date nothing is drawn, nobody has a match and wishlists are open', async () => {
		const { service } = santa(at(2026, 12, 8, 12, 0));

		expect(await service.getStatus()).toEqual({
			state: 'NotDrawn',
			drawAt,
			drawBlockedReason: null,
			wishlistsLocked: false
		});
		expect(await service.getReceiverSlug('mika')).toBeNull();
	});

	it('the Host can look up every match once drawn, while friends still get nothing but their own', async () => {
		const { service, setNow } = santa(at(2026, 12, 8, 12, 0));
		expect(await service.getMatchesAsHost()).toEqual([]);

		setNow(drawAt);

		expect(await service.getMatchesAsHost()).toEqual(secretSantaSeed);
		expect(await service.getPairings()).toEqual([]);
	});

	it('at the draw date the names are drawn by themselves and wishlists lock; Mika gets Sky', async () => {
		const { service, setNow } = santa(at(2026, 12, 8, 12, 0));
		setNow(drawAt);

		expect((await service.getStatus()).wishlistsLocked).toBe(true);
		expect(await service.getState()).toBe('Drawn');
		expect(await service.getReceiverSlug('mika')).toBe('sky');
	});

	it('the circle is revealed when the gift exchange starts', async () => {
		const { service } = santa(at(2026, 12, 26, 22, 45));

		expect(await service.getState()).toBe('Revealed');
		expect(await service.getPairings()).toHaveLength(12);
	});

	it('with fewer than three in, the draw waits and says why', async () => {
		const { service } = santa(at(2026, 12, 10, 12, 0), 2);

		const status = await service.getStatus();

		expect(status.state).toBe('NotDrawn');
		expect(status.drawBlockedReason).toMatch(/at least 3 people/);
		expect(problemMessageOf(await service.draw().catch((e: unknown) => e))).toBe(
			'The draw needs at least 3 people who have joined.'
		);
	});

	it('the Host can draw now; showing matches before any draw is refused', async () => {
		const { service } = santa(at(2026, 12, 5, 12, 0));
		let changes = 0;
		service.onStateChanged(() => changes++);

		const refused = await service.setState('Drawn').catch((e: unknown) => e);
		await service.draw();

		expect(problemMessageOf(refused)).toBe('Draw the names first. There are no matches to show yet.');
		expect(await service.getState()).toBe('Drawn');
		expect(changes).toBe(1);
	});

	it('a redraw after the reveal is refused', async () => {
		const { service } = santa(at(2026, 12, 26, 23, 0));

		expect(problemMessageOf(await service.draw().catch((e: unknown) => e))).toBe(
			'The circle is already revealed. Set it back to Drawn before drawing again.'
		);
	});

	it('the draw date has to be before the party starts, and moving it tells the party', async () => {
		let partyHeard = 0;
		const service = new InMemorySecretSantaService(
			{
				now: () => at(2026, 12, 5, 12, 0),
				partyStartsAt: () => at(2026, 12, 26, 19, 0),
				exchangeAt: () => at(2026, 12, 26, 22, 45),
				joinedCount: async () => 12,
				onDrawDateChanged: () => partyHeard++
			},
			drawAt
		);

		const refused = await service.setDrawDate(at(2026, 12, 27, 0, 0)).catch((e: unknown) => e);
		const status = await service.setDrawDate(at(2026, 12, 6, 9, 0));

		expect(problemMessageOf(refused)).toBe('The draw has to happen before the party starts.');
		expect(status.drawAt).toBe(at(2026, 12, 6, 9, 0));
		expect(partyHeard).toBe(1);
	});
});
describe('InMemoryWishlistService', () => {
	it("Sky's seeded wishlist has four items", async () => {
		const items = await new InMemoryWishlistService().get('sky');

		expect(items).toHaveLength(4);
		expect(items[0].title).toBe('Fuzzy winter socks');
	});

	it("add, update and remove change only that person's list", async () => {
		const service = new InMemoryWishlistService();
		const item: WishlistItem = {
			id: 'globe',
			title: 'Snow globe',
			note: 'A small one',
			priceHint: '~₱250'
		};

		await service.add('mika', item);
		await service.update('mika', { ...item, title: 'Big snow globe' });
		const afterUpdate = await service.get('mika');

		expect(afterUpdate.some((i) => i.id === item.id && i.title === 'Big snow globe')).toBe(true);
		expect(afterUpdate).toHaveLength(4);

		await service.remove('mika', item.id);

		expect((await service.get('mika')).some((i) => i.id === item.id)).toBe(false);
		expect(await service.get('sky')).toHaveLength(4);
	});

	it('someone without a wishlist gets an empty list', async () => {
		expect(await new InMemoryWishlistService().get('nobody')).toEqual([]);
	});
});

describe('Secret Santa pairing rules', () => {
	it('the mock draw is valid', () => {
		expect(nobodyDrawsThemselves(secretSantaSeed)).toBe(true);
		expect(everyoneGivesOnce(secretSantaSeed, everyoneSlugs)).toBe(true);
		expect(everyoneReceivesOnce(secretSantaSeed, everyoneSlugs)).toBe(true);
		expect(isValidDraw(secretSantaSeed, everyoneSlugs)).toBe(true);
	});

	it('Mika buys for Sky', () => {
		expect(hasPair(secretSantaSeed, 'mika', 'sky')).toBe(true);
	});

	it('the mock draw is one ring through all twelve', () => {
		const loops = giftLoops(secretSantaSeed);

		expect(loops).toHaveLength(1);
		expect(loops[0]).toHaveLength(everyoneSlugs.length);
	});

	it('two separate loops come back as two', () => {
		expect(
			giftLoops([pair('a', 'b'), pair('b', 'a'), pair('c', 'd'), pair('d', 'c')])
		).toHaveLength(2);
	});

	it('drawing yourself is invalid', () => {
		const pairings = [pair('andi', 'andi'), pair('bea', 'bea')];

		expect(nobodyDrawsThemselves(pairings)).toBe(false);
		expect(isValidDraw(pairings, ['andi', 'bea'])).toBe(false);
	});

	it('giving twice or receiving twice is invalid', () => {
		const pairings = [pair('andi', 'bea'), pair('andi', 'dana'), pair('dana', 'bea')];
		const people = ['andi', 'bea', 'dana'];

		expect(everyoneGivesOnce(pairings, people)).toBe(false);
		expect(everyoneReceivesOnce(pairings, people)).toBe(false);
	});

	it('leaving someone out is invalid', () => {
		expect(isValidDraw([pair('andi', 'bea'), pair('bea', 'andi')], ['andi', 'bea', 'dana'])).toBe(
			false
		);
	});

	it('gift loops cover everyone once and follow giver to receiver', () => {
		const loops = giftLoops(secretSantaSeed);

		expect(loops.flat().sort()).toEqual([...everyoneSlugs].sort());
		for (const loop of loops) {
			loop.forEach((giver, index) => {
				expect(hasPair(secretSantaSeed, giver, loop[(index + 1) % loop.length])).toBe(true);
			});
		}
	});

	it('a single ring comes back as one loop', () => {
		const loops = giftLoops([pair('a', 'b'), pair('b', 'c'), pair('c', 'a')]);

		expect(loops).toEqual([['a', 'b', 'c']]);
	});
});
