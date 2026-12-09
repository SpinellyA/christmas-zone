import { describe, expect, it } from 'vitest';
import { InMemoryPotluckService } from '#lib/features/potluck/inMemoryPotluckService.ts';
import type { PotluckSeat } from '#lib/features/potluck/potluckSeat.ts';
import { InMemoryParticipantService } from '#lib/features/participants/inMemoryParticipantService.ts';
import { participantDtoOf } from '#lib/features/participants/participantDtoOf.ts';
import { participantSeed } from '#lib/features/participants/participantSeed.ts';
import type { Participant } from '#lib/features/participants/participant.ts';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { ApiProblem, problemMessageOf } from '#lib/shared/http/apiProblem.ts';
import { fakeAnswer, fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import { HttpTabService, type TabDto } from './httpTabService.ts';
import { InMemoryTabLock } from './inMemoryTabLock.ts';
import { InMemoryTabService } from './inMemoryTabService.ts';
import { pesos, pesosFromInput, pesoText } from './pesos.ts';
import { TAB_LOCKED_MESSAGE, type Tab } from './tab.ts';
import { calculateTab, fairShareOf, tankProblem, type TabSeat } from './tabCalculator.ts';
import { netWordFor, statusWordFor, yourNumberOf } from './tabCopy.ts';
import { tankPreview } from './tankPreview.ts';

/** The API's worked example (`TabCalculator` docs and the contract). */
const lechon: TabSeat = { price: 6000, claimedBySlug: 'bea', waived: false };
const ice: TabSeat = { price: 400, claimedBySlug: 'dex', waived: false };
const members = ['bea', 'devhost', 'dex', 'mika', 'sam'];
const evenly = members.map((slug) => ({ slug, tankAmount: null }));
const samTanks = members.map((slug) => ({ slug, tankAmount: slug === 'sam' ? 2000 : null }));

const lineOf = (result: ReturnType<typeof calculateTab>, slug: string) =>
	result.members.find((line) => line.slug === slug)!;
const sumOf = (values: number[]) => values.reduce((sum, value) => sum + value, 0);

describe('the tab maths (the API worked example)', () => {
	it('total 6400, fair share 1280; Sam tanks 2000, everyone else pays 1100', () => {
		const result = calculateTab(samTanks, [lechon, ice]);

		expect(result.total).toBe(6400);
		expect(result.fairShare).toBe(1280);
		expect(result.members.map((line) => [line.slug, line.share])).toEqual([
			['bea', 1100],
			['devhost', 1100],
			['dex', 1100],
			['mika', 1100],
			['sam', 2000]
		]);
	});

	it('nets: Sam +2000, Bea −4900, Dex +700, Devhost +1100, Mika +1100, adding up to zero', () => {
		const result = calculateTab(samTanks, [lechon, ice]);

		expect(lineOf(result, 'sam').net).toBe(2000);
		expect(lineOf(result, 'bea').net).toBe(-4900);
		expect(lineOf(result, 'dex').net).toBe(700);
		expect(lineOf(result, 'devhost').net).toBe(1100);
		expect(lineOf(result, 'mika').net).toBe(1100);
		expect(sumOf(result.members.map((line) => line.net))).toBe(0);
		expect(lineOf(result, 'sam').tankActive).toBe(true);
	});

	it('an even split: 1280 each, and the shares still add up to exactly the total', () => {
		const result = calculateTab(evenly, [lechon, ice]);

		expect(result.members.map((line) => line.share)).toEqual([1280, 1280, 1280, 1280, 1280]);
		expect(lineOf(result, 'bea').fronted).toBe(6000);
	});

	it('leftover pesos go one each to the first members by slug', () => {
		const result = calculateTab(evenly, [{ price: 1003, claimedBySlug: 'mika', waived: false }]);

		expect(fairShareOf(1003, 5)).toBe(201);
		expect(result.members.map((line) => line.share)).toEqual([201, 201, 201, 200, 200]);
		expect(sumOf(result.members.map((line) => line.share))).toBe(1003);
	});

	it('waived and open seats are not on the tab', () => {
		const result = calculateTab(evenly, [
			lechon,
			{ price: 900, claimedBySlug: 'mika', waived: true },
			{ price: 300, claimedBySlug: null, waived: false }
		]);

		expect(result.total).toBe(6000);
		expect(lineOf(result, 'mika').fronted).toBe(0);
	});

	it('tanks above a shrunk total are scaled down in proportion and the others pay nothing', () => {
		const tanks = members.map((slug) => ({
			slug,
			tankAmount: slug === 'sam' ? 3000 : slug === 'mika' ? 1000 : null
		}));
		const result = calculateTab(tanks, [{ price: 2000, claimedBySlug: 'bea', waived: false }]);

		expect(lineOf(result, 'sam').share).toBe(1500);
		expect(lineOf(result, 'mika').share).toBe(500);
		expect(lineOf(result, 'dex').share).toBe(0);
		expect(sumOf(result.members.map((line) => line.share))).toBe(2000);
	});

	it('a tank that falls below a grown fair share is set aside: that person splits evenly', () => {
		const tanks = members.map((slug) => ({ slug, tankAmount: slug === 'sam' ? 1000 : null }));
		const result = calculateTab(tanks, [lechon, ice]);

		expect(lineOf(result, 'sam').tankActive).toBe(false);
		expect(lineOf(result, 'sam').tankAmount).toBe(1000);
		expect(lineOf(result, 'sam').share).toBe(1280);
	});

	it('a tank is at least the fair share and at most the total, and needs something on the tab', () => {
		expect(tankProblem(1000, 6400, 5)).toBe('A tank has to be at least the fair share (₱1280).');
		expect(tankProblem(7000, 6400, 5)).toBe("A tank can't be more than the whole tab (₱6400).");
		expect(tankProblem(100, 0, 5)).toBe("There's nothing on the tab to tank yet.");
		expect(tankProblem(2000, 6400, 5)).toBeNull();
	});
});

/** A tab as the API would answer the worked example, before Sam tanks. */
function exampleTab(): Tab {
	const person = (slug: string) => ({ ...participantSeed[0], slug, tag: slug }) as Participant;
	const result = calculateTab(evenly, [lechon, ice]);
	return {
		total: result.total,
		fairShare: result.fairShare,
		locked: false,
		members: result.members.map((line) => ({
			participant: person(line.slug),
			share: line.share,
			fronted: line.fronted,
			net: line.net,
			tankAmount: null,
			tankActive: false,
			status: 'Pending',
			agreedNet: null,
			agreementStale: false
		})),
		potLines: [
			{ seatId: 'l', label: 'Lechon', category: 'Mains', price: 6000, claimedBy: 'bea' },
			{ seatId: 'i', label: 'Ice', category: 'Ice & Utilities', price: 400, claimedBy: 'dex' }
		]
	};
}

describe('the tank preview (before saving)', () => {
	it("shows everyone else's share dropping to 1100 when Sam tanks 2000, and Sam's net", () => {
		const preview = tankPreview(exampleTab(), 'sam', 2000);

		expect(preview.problem).toBeNull();
		expect(preview.othersShare).toEqual({ low: 1100, high: 1100 });
		expect(preview.yourNet).toBe(2000);
	});

	it('says why a tank would be refused', () => {
		expect(tankPreview(exampleTab(), 'sam', 900).problem).toBe(
			'A tank has to be at least the fair share (₱1280).'
		);
	});

	it('back to an even split is the plain split', () => {
		expect(tankPreview(exampleTab(), 'sam', null).othersShare).toEqual({ low: 1280, high: 1280 });
	});
});

describe('the words for your number', () => {
	it('positive pays the pot, negative is paid back, zero is square', () => {
		expect(yourNumberOf(700, false)).toEqual({ headline: 'You pay the pot', amount: 700, direction: 'pay' });
		expect(yourNumberOf(-4900, false)).toEqual({
			headline: 'The Host pays you back',
			amount: 4900,
			direction: 'receive'
		});
		expect(yourNumberOf(0, false).amount).toBeNull();
	});

	it('the Host is never told the Host pays them', () => {
		expect(yourNumberOf(-300, true).headline).toBe('You keep back from the pot');
	});

	it('statuses and nets are plain words', () => {
		expect(statusWordFor('Pending', false)).toBe('Pending');
		expect(statusWordFor('Agreed', true)).toBe('Agreed, number changed');
		expect(statusWordFor('Paid', false)).toBe('Paid');
		expect(netWordFor(-4900)).toBe('Gets ₱4,900 back');
		expect(netWordFor(700)).toBe('Pays ₱700');
	});

	it('pesos read and write with thousands separators', () => {
		expect(pesos(6400)).toBe('6,400');
		expect(pesoText(-4900)).toBe('−₱4,900');
		expect(pesosFromInput('₱1,200')).toBe(1200);
		expect(pesosFromInput('12.5')).toBeNull();
	});
});

describe('InMemoryTabService: the API rules on the mock data', () => {
	function mockTab() {
		const lock = new InMemoryTabLock();
		const seats: PotluckSeat[] = [
			{ id: 'l', category: 'Mains', label: 'Lechon', price: 6000, openedBySlug: 'bea', claimedBySlug: 'bea', waived: false },
			{ id: 'i', category: 'Ice & Utilities', label: 'Ice', price: 400, openedBySlug: 'dex', claimedBySlug: 'dex', waived: false }
		];
		const potluck = new InMemoryPotluckService(lock, seats);
		const tab = new InMemoryTabService(potluck, new InMemoryParticipantService(), lock, {});
		return { tab, potluck, lock };
	}

	it('splits between everyone who has joined (twelve), nets adding up to zero', async () => {
		const { tab } = mockTab();

		const current = await tab.getTab();

		expect(current.members).toHaveLength(12);
		expect(current.total).toBe(6400);
		expect(current.fairShare).toBe(534);
		expect(sumOf(current.members.map((member) => member.net))).toBe(0);
		expect(current.potLines.map((line) => line.label)).toEqual(['Lechon', 'Ice']);
	});

	it('agreeing stores the number; a later change makes the agreement stale', async () => {
		const { tab, potluck } = mockTab();
		await tab.updateMine({ agreed: true, tankAmount: null }, 'mika');

		const agreed = (await tab.getTab()).members.find((m) => m.participant.slug === 'mika')!;
		await potluck.updateClaim('i', { waive: true, price: null }, { slug: 'dex', isHost: false });
		const after = (await tab.getTab()).members.find((m) => m.participant.slug === 'mika')!;

		expect(agreed).toMatchObject({ status: 'Agreed', agreementStale: false, agreedNet: agreed.net });
		expect(after.agreementStale).toBe(true);
		expect(after.status).toBe('Agreed');
	});

	it('a tank below the fair share is refused in the API words', async () => {
		const { tab } = mockTab();

		const error = await tab.updateMine({ agreed: false, tankAmount: 100 }, 'sam').catch((e: unknown) => e);

		expect(error).toBeInstanceOf(ApiProblem);
		expect(problemMessageOf(error)).toBe('A tank has to be at least the fair share (₱534).');
	});

	it('while locked, tanks are refused (409) but agreeing still works; the Host marks paid', async () => {
		const { tab } = mockTab();
		await tab.setLocked(true);

		const error = await tab.updateMine({ agreed: false, tankAmount: 2000 }, 'sam').catch((e: unknown) => e);
		const agreed = await tab.updateMine({ agreed: true, tankAmount: null }, 'sam');
		const paid = await tab.setPaid('sam', true);

		expect((error as ApiProblem).status).toBe(409);
		expect(problemMessageOf(error)).toBe(TAB_LOCKED_MESSAGE);
		expect(agreed.members.find((m) => m.participant.slug === 'sam')!.status).toBe('Agreed');
		expect(paid.members.find((m) => m.participant.slug === 'sam')!.status).toBe('Paid');
		expect(paid.locked).toBe(true);
	});

	it('the demo seed has one tank, an agreement and a paid friend', async () => {
		const lock = new InMemoryTabLock();
		const potluck = new InMemoryPotluckService(lock);
		const current = await new InMemoryTabService(potluck, new InMemoryParticipantService(), lock).getTab();

		expect(current.members.filter((m) => m.tankAmount !== null && m.tankActive)).toHaveLength(1);
		expect(current.members.find((m) => m.participant.slug === 'bea')!.status).toBe('Agreed');
		expect(current.members.find((m) => m.participant.slug === 'dex')!.status).toBe('Paid');
	});
});

describe('HttpTabService', () => {
	const BASE = 'http://localhost:5300';
	const dto: TabDto = {
		total: 6400,
		fairShare: 1280,
		locked: false,
		members: [
			{
				participant: participantDtoOf(participantSeed.find((p) => p.slug === 'sam')!),
				share: 2000,
				fronted: 0,
				net: 2000,
				tankAmount: 2000,
				tankActive: true,
				status: 'Pending',
				agreedNet: null,
				agreementStale: false
			}
		],
		potLines: []
	};

	it('reads the tab, agrees and tanks with PUT /api/tab/me, and the Host marks paid and locks', async () => {
		const fetch = fakeFetch({
			'/api/tab': dto,
			'PUT /api/tab/me': dto,
			'PUT /api/admin/tab/sam': dto,
			'PUT /api/admin/tab/lock': { ...dto, locked: true }
		});
		const service = new HttpTabService(new ApiClient(BASE, fetch));
		let changed = 0;
		service.onChanged(() => changed++);

		const tab = await service.getTab();
		await service.updateMine({ agreed: true, tankAmount: 2000 }, 'sam');
		await service.setPaid('sam', true);
		const locked = await service.setLocked(true);

		expect(tab.members[0].participant.slug).toBe('sam');
		expect(locked.locked).toBe(true);
		expect(fetch.requests.slice(1).map((r) => [r.method, new URL(r.url).pathname, r.body])).toEqual([
			['PUT', '/api/tab/me', { agreed: true, tankAmount: 2000 }],
			['PUT', '/api/admin/tab/sam', { paid: true }],
			['PUT', '/api/admin/tab/lock', { locked: true }]
		]);
		expect(changed).toBe(3);
	});

	it('a refused tank comes back in the API words', async () => {
		const fetch = fakeFetch({
			'PUT /api/tab/me': fakeAnswer(400, {
				errors: { generalErrors: ['A tank has to be at least the fair share (₱1280).'] }
			})
		});

		const error = await new HttpTabService(new ApiClient(BASE, fetch))
			.updateMine({ agreed: false, tankAmount: 10 }, 'sam')
			.catch((e: unknown) => e);

		expect(problemMessageOf(error)).toBe('A tank has to be at least the fair share (₱1280).');
	});
});
