import { describe, expect, it } from 'vitest';
import { InMemoryTabLock } from '#lib/features/tab/inMemoryTabLock.ts';
import { TAB_LOCKED_MESSAGE } from '#lib/features/tab/tab.ts';
import { ApiProblem, problemMessageOf } from '#lib/shared/http/apiProblem.ts';
import { InMemoryPotluckService } from './inMemoryPotluckService.ts';
import { ICE_AND_UTILITIES, potluckCategories } from './potluckCategories.ts';
import {
	ALREADY_CLAIMED,
	CANNOT_DELETE,
	canChangeClaim,
	canClaim,
	canRemove,
	NOT_YOUR_CLAIM,
	seatProblem
} from './potluckRules.ts';
import type { PotluckSeat } from './potluckSeat.ts';
import { openSeatsLine, potluckSummaryOf } from './potluckSummary.ts';

const mika = { slug: 'mika', isHost: false };
const toni = { slug: 'toni', isHost: false };
const host = { slug: 'andi', isHost: true };

const seat = (change: Partial<PotluckSeat> = {}): PotluckSeat => ({
	id: 's1',
	category: 'Mains',
	label: 'Lechon',
	price: 6000,
	openedBySlug: 'mika',
	claimedBySlug: null,
	waived: false,
	...change
});

async function refusalOf(action: Promise<unknown>): Promise<ApiProblem> {
	const error = await action.catch((e: unknown) => e);
	expect(error).toBeInstanceOf(ApiProblem);
	return error as ApiProblem;
}

function table() {
	const lock = new InMemoryTabLock();
	return { lock, potluck: new InMemoryPotluckService(lock, []) };
}

describe('the categories', () => {
	it('are Mains, Sides, Desserts, Drinks and Ice & Utilities, in that order', () => {
		expect(potluckCategories).toEqual(['Mains', 'Sides', 'Desserts', 'Drinks', ICE_AND_UTILITIES]);
	});
});

describe('who may do what to a seat', () => {
	it('anyone can claim an open seat, but not while the tab is locked', () => {
		expect(canClaim(seat(), false)).toBe(true);
		expect(canClaim(seat(), true)).toBe(false);
		expect(canClaim(seat({ claimedBySlug: 'toni' }), false)).toBe(false);
	});

	it('only the claimer changes their claim, and not while locked', () => {
		const mine = seat({ claimedBySlug: 'mika' });

		expect(canChangeClaim(mine, mika, false)).toBe(true);
		expect(canChangeClaim(mine, toni, false)).toBe(false);
		expect(canChangeClaim(mine, mika, true)).toBe(false);
	});

	it('the opener removes it while nobody has claimed it; the Host removes any', () => {
		expect(canRemove(seat(), mika, false)).toBe(true);
		expect(canRemove(seat(), toni, false)).toBe(false);
		expect(canRemove(seat({ claimedBySlug: 'toni' }), mika, false)).toBe(false);
		expect(canRemove(seat({ claimedBySlug: 'toni' }), host, false)).toBe(true);
	});

	it('a claimed seat stays while the tab is locked, even for the Host; an open one can still go', () => {
		expect(canRemove(seat({ claimedBySlug: 'toni' }), host, true)).toBe(false);
		expect(canRemove(seat(), mika, true)).toBe(true);
	});

	it('a new seat needs a label under 60 characters and a whole price from 0 to 1,000,000', () => {
		expect(seatProblem('  ', 100)?.message).toBe('Say what it is first.');
		expect(seatProblem('x'.repeat(61), 100)?.message).toBe('Keep it under 60 characters.');
		expect(seatProblem('Ice', -1)?.field).toBe('price');
		expect(seatProblem('Ice', 1.5)?.field).toBe('price');
		expect(seatProblem('Ice', 0)).toBeNull();
	});
});

describe('InMemoryPotluckService: the API rules', () => {
	it('anyone opens a seat; it starts open, not waived, opened by them', async () => {
		const { potluck } = table();

		const opened = await potluck.openSeat({ category: 'Desserts', label: ' Leche flan ', price: 600 }, mika);

		expect(opened).toMatchObject({ label: 'Leche flan', openedBySlug: 'mika', claimedBySlug: null, waived: false });
		expect(await potluck.getSeats()).toHaveLength(1);
	});

	it('refuses an unknown category with the list of real ones', async () => {
		const { potluck } = table();

		const error = await refusalOf(potluck.openSeat({ category: 'Ice', label: 'Ice', price: 100 }, mika));

		expect(problemMessageOf(error)).toBe(
			'Pick a category: Mains, Sides, Desserts, Drinks, Ice & Utilities.'
		);
	});

	it('one claimer per seat: the second gets a 409', async () => {
		const { potluck } = table();
		const opened = await potluck.openSeat({ category: 'Mains', label: 'Lechon', price: 6000 }, mika);
		await potluck.claim(opened.id, { waive: false, price: null }, toni);

		const error = await refusalOf(potluck.claim(opened.id, { waive: false, price: null }, mika));

		expect(error.status).toBe(409);
		expect(problemMessageOf(error)).toBe(ALREADY_CLAIMED);
	});

	it('claiming with a price sets it; null keeps the price', async () => {
		const { potluck } = table();
		const opened = await potluck.openSeat({ category: 'Mains', label: 'Lechon', price: 6000 }, mika);

		const kept = await potluck.claim(opened.id, { waive: false, price: null }, toni);
		const changed = await potluck.updateClaim(opened.id, { waive: false, price: 5500 }, toni);

		expect(kept.price).toBe(6000);
		expect(changed.price).toBe(5500);
	});

	it('waive toggles on and off, and releasing reopens the seat not waived with its price kept', async () => {
		const { potluck } = table();
		const opened = await potluck.openSeat({ category: 'Drinks', label: 'Hot chocolate', price: 500 }, mika);

		const waived = await potluck.claim(opened.id, { waive: true, price: null }, mika);
		const unwaived = await potluck.updateClaim(opened.id, { waive: false, price: null }, mika);
		await potluck.updateClaim(opened.id, { waive: true, price: 450 }, mika);
		const released = await potluck.release(opened.id, mika);

		expect(waived.waived).toBe(true);
		expect(unwaived.waived).toBe(false);
		expect(released).toMatchObject({ claimedBySlug: null, waived: false, price: 450 });
	});

	it("only the claimer can change or release a claim (403, That seat isn't yours.)", async () => {
		const { potluck } = table();
		const opened = await potluck.openSeat({ category: 'Mains', label: 'Lechon', price: 6000 }, mika);
		await potluck.claim(opened.id, { waive: false, price: null }, toni);

		const change = await refusalOf(potluck.updateClaim(opened.id, { waive: true, price: null }, mika));
		const release = await refusalOf(potluck.release(opened.id, mika));

		expect([change.status, release.status]).toEqual([403, 403]);
		expect(problemMessageOf(change)).toBe(NOT_YOUR_CLAIM);
	});

	it('removing: the opener while unclaimed, the Host any, anyone else a 403', async () => {
		const { potluck } = table();
		const a = await potluck.openSeat({ category: 'Mains', label: 'Ham', price: 1500 }, mika);
		const b = await potluck.openSeat({ category: 'Mains', label: 'Lechon', price: 6000 }, mika);
		await potluck.claim(b.id, { waive: false, price: null }, toni);

		const stranger = await refusalOf(potluck.remove(a.id, toni));
		const openerAfterClaim = await refusalOf(potluck.remove(b.id, mika));
		await potluck.remove(a.id, mika);
		await potluck.remove(b.id, host);

		expect(stranger.status).toBe(403);
		expect(problemMessageOf(openerAfterClaim)).toBe(CANNOT_DELETE);
		expect(await potluck.getSeats()).toEqual([]);
	});

	it('while the tab is locked: opening works; claims, changes, releases and removing a claimed seat are 409', async () => {
		const { potluck, lock } = table();
		const claimed = await potluck.openSeat({ category: 'Mains', label: 'Lechon', price: 6000 }, mika);
		await potluck.claim(claimed.id, { waive: false, price: null }, mika);
		const open = await potluck.openSeat({ category: 'Sides', label: 'Rice', price: 300 }, mika);
		lock.locked = true;

		await potluck.openSeat({ category: 'Drinks', label: 'Soda', price: 700 }, toni);
		const refusals = await Promise.all([
			refusalOf(potluck.claim(open.id, { waive: false, price: null }, toni)),
			refusalOf(potluck.updateClaim(claimed.id, { waive: true, price: null }, mika)),
			refusalOf(potluck.release(claimed.id, mika)),
			refusalOf(potluck.remove(claimed.id, host))
		]);

		expect(refusals.map((error) => error.status)).toEqual([409, 409, 409, 409]);
		expect(problemMessageOf(refusals[0])).toBe(TAB_LOCKED_MESSAGE);
	});

	it('lists seats in category order, then oldest first', async () => {
		const { potluck } = table();
		await potluck.openSeat({ category: 'Drinks', label: 'Soda', price: 700 }, mika);
		await potluck.openSeat({ category: 'Mains', label: 'Ham', price: 1500 }, mika);
		await potluck.openSeat({ category: 'Mains', label: 'Lechon', price: 6000 }, mika);

		expect((await potluck.getSeats()).map((s) => s.label)).toEqual(['Ham', 'Lechon', 'Soda']);
	});
});

describe('the table at a glance', () => {
	it('counts open seats and what is on The Tab (claimed, not waived)', () => {
		const summary = potluckSummaryOf([
			seat({ id: 'a', price: 6000, claimedBySlug: 'bea' }),
			seat({ id: 'b', price: 500, claimedBySlug: 'bea', waived: true }),
			seat({ id: 'c', price: 300 })
		]);

		expect(summary).toEqual({ openSeats: 1, onTheTab: 6000, waivedSeats: 1 });
		expect(openSeatsLine(1)).toBe('One seat still open.');
		expect(openSeatsLine(0)).toBe("Every seat is claimed. That's a feast.");
	});

	it('the mock table has prices, some seats waived', async () => {
		const seats = await new InMemoryPotluckService().getSeats();

		expect(seats.length).toBeGreaterThan(5);
		expect(seats.some((s) => s.waived)).toBe(true);
		expect(seats.every((s) => potluckCategories.includes(s.category))).toBe(true);
	});
});
