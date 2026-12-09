import { describe, expect, it } from 'vitest';
import { InMemoryParticipantService } from '#lib/features/participants/inMemoryParticipantService.ts';
import { participantSeed } from '#lib/features/participants/participantSeed.ts';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { ApiProblem } from '#lib/shared/http/apiProblem.ts';
import { fakeAnswer, fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import { standingLine, type AdminLocationRow } from './adminLocationRow.ts';
import type { AdminLocationService } from './adminLocationService.ts';
import { nearestArea } from './cebuAreas.ts';
import { HttpAdminLocationService, type AdminLocationRowDto } from './httpAdminLocationService.ts';
import { InMemoryAdminLocationService } from './inMemoryAdminLocationService.ts';
import { blurredLocationOf, BLUR_MAX_METRES, BLUR_MIN_METRES, metresBetween } from './locationBlur.ts';
import { locationChangeBody } from './locationChange.ts';
import { LocationDesk } from './locationDesk.svelte.ts';
import { isInsideMetroCebu } from './metroCebuBounds.ts';
import { optimisticRow } from './optimisticRow.ts';

const mikaRow: AdminLocationRowDto = {
	slug: 'mika',
	tag: 'MikaElf',
	fullName: 'Mock Mika',
	photoUrl: null,
	color: '#33D6F0',
	status: 'Joined',
	livesAtHouse: false,
	exactLat: 10.3196,
	exactLng: 123.9172,
	location: { lat: 10.3221, lng: 123.9195, area: 'Mabolo' }
};

describe('the blur and the neighbourhoods', () => {
	it('moves a pin 250–450 m, the same way every time for the same person', () => {
		const exact = { lat: 10.3196, lng: 123.9172 };
		const once = blurredLocationOf('mika', exact.lat, exact.lng);
		const again = blurredLocationOf('mika', exact.lat, exact.lng);
		const distance = metresBetween(exact, once);

		expect(again).toEqual(once);
		expect(distance).toBeGreaterThanOrEqual(BLUR_MIN_METRES - 2);
		expect(distance).toBeLessThanOrEqual(BLUR_MAX_METRES + 2);
		expect(blurredLocationOf('bea', exact.lat, exact.lng)).not.toEqual(once);
	});

	it('names the nearest area', () => {
		expect(nearestArea(10.3445, 123.9115)).toBe('Banilad');
		expect(nearestArea(10.309, 123.969)).toBe('Mactan');
		expect(nearestArea(10.338, 123.937)).toBe('Mandaue');
	});

	it('keeps pins inside Metro Cebu', () => {
		expect(isInsideMetroCebu(10.33, 123.9)).toBe(true);
		expect(isInsideMetroCebu(10.6, 123.9)).toBe(false);
		expect(isInsideMetroCebu(10.33, 124.2)).toBe(false);
		expect(isInsideMetroCebu(Number.NaN, 123.9)).toBe(false);
	});
});

describe('the location changes', () => {
	it('sends exactly one of the three bodies', () => {
		expect(locationChangeBody({ kind: 'pin', lat: 10.3, lng: 123.9 })).toEqual({ lat: 10.3, lng: 123.9 });
		expect(locationChangeBody({ kind: 'house' })).toEqual({ livesAtHouse: true });
		expect(locationChangeBody({ kind: 'clear' })).toEqual({ clear: true });
	});

	it('says where each row stands', () => {
		const row = { ...mikaRow, color: '#33d6f0' } as AdminLocationRow;

		expect(standingLine(row)).toBe('Placed around Mabolo');
		expect(standingLine(optimisticRow(row, { kind: 'house' }))).toBe('At the TCZ House');
		expect(standingLine(optimisticRow(row, { kind: 'clear' }))).toBe('Not placed');
		expect(standingLine(optimisticRow(row, { kind: 'pin', lat: 10.3, lng: 123.9 }))).toBe('Placed, saving…');
	});
});

describe('HttpAdminLocationService', () => {
	function serviceWith(routes: Record<string, unknown>) {
		const fetch = fakeFetch(routes);
		let saved = 0;
		const service = new HttpAdminLocationService(new ApiClient('http://localhost:5300/', fetch), () => saved++);
		return { service, fetch, saved: () => saved };
	}

	it('reads everyone with their exact pin and public point', async () => {
		const { service } = serviceWith({ '/api/admin/locations': [mikaRow] });

		const [mika] = await service.list();

		expect(mika).toMatchObject({ slug: 'mika', color: '#33d6f0', exactLat: 10.3196, location: { area: 'Mabolo' } });
	});

	it('puts each of the three shapes to the right address, and tells the guest list', async () => {
		const answer = { ...mikaRow, livesAtHouse: true, exactLat: null, exactLng: null, location: null };
		const { service, fetch, saved } = serviceWith({ 'PUT /api/admin/participants/mika/location': answer });

		await service.set('mika', { kind: 'pin', lat: 10.31, lng: 123.91 });
		await service.set('mika', { kind: 'house' });
		const row = await service.set('mika', { kind: 'clear' });

		expect(fetch.requests.map((request) => [request.method, new URL(request.url).pathname, request.body])).toEqual([
			['PUT', '/api/admin/participants/mika/location', { lat: 10.31, lng: 123.91 }],
			['PUT', '/api/admin/participants/mika/location', { livesAtHouse: true }],
			['PUT', '/api/admin/participants/mika/location', { clear: true }]
		]);
		expect(row).toMatchObject({ livesAtHouse: true, location: null });
		expect(saved()).toBe(3);
	});

	it("passes on the server's refusal", async () => {
		const { service, saved } = serviceWith({
			'PUT /api/admin/participants/mika/location': fakeAnswer(400, { errors: { lat: ['Outside Metro Cebu.'] } })
		});

		await expect(service.set('mika', { kind: 'pin', lat: 11, lng: 123.9 })).rejects.toMatchObject({
			status: 400,
			messages: ['Outside Metro Cebu.']
		});
		expect(saved()).toBe(0);
	});
});

describe('InMemoryAdminLocationService', () => {
	function demo() {
		const participants = new InMemoryParticipantService(participantSeed);
		return { participants, service: new InMemoryAdminLocationService(participants) };
	}

	it('lists exact pins for the Host, and nothing exact for the House residents', async () => {
		const { service } = demo();
		const rows = await service.list();

		expect(rows.find((row) => row.slug === 'dana')).toMatchObject({ exactLat: 10.3452, location: { area: expect.any(String) } });
		expect(rows.filter((row) => row.livesAtHouse).map((row) => [row.slug, row.exactLat, row.location])).toEqual([
			['andi', null, null],
			['bea', null, null]
		]);
	});

	it('pins someone: the guest list gets only the blurred point and its area', async () => {
		const { service, participants } = demo();

		const row = await service.set('dex', { kind: 'pin', lat: 10.3445, lng: 123.9115 });
		const dex = await participants.getBySlug('dex');

		expect(row).toMatchObject({ exactLat: 10.3445, exactLng: 123.9115, livesAtHouse: false });
		expect(dex?.location).toEqual(row.location);
		expect(dex?.location?.lat).not.toBe(10.3445);
		expect(metresBetween({ lat: 10.3445, lng: 123.9115 }, dex!.location!)).toBeGreaterThan(200);
	});

	it('moves someone into the House (clearing the pin) and takes them off the map', async () => {
		const { service, participants } = demo();

		await service.set('mika', { kind: 'house' });
		expect(await participants.getBySlug('mika')).toMatchObject({ livesAtHouse: true, location: null });
		expect((await service.list()).find((row) => row.slug === 'mika')).toMatchObject({ exactLat: null });

		await service.set('mika', { kind: 'clear' });
		expect(await participants.getBySlug('mika')).toMatchObject({ livesAtHouse: false, location: null });
	});

	it('refuses a pin outside Metro Cebu (400) and someone not on the list (404)', async () => {
		const { service } = demo();

		await expect(service.set('mika', { kind: 'pin', lat: 10.7, lng: 123.9 })).rejects.toMatchObject({ status: 400 });
		await expect(service.set('nobody', { kind: 'clear' })).rejects.toMatchObject({ status: 404 });
	});
});

describe('the locations desk', () => {
	const row = { ...mikaRow, color: '#33d6f0' } as AdminLocationRow;

	function deskWith(set: AdminLocationService['set']) {
		return new LocationDesk({ list: async () => [row], set });
	}

	it('shows a change at once, then the saved row with what visitors see', async () => {
		let finish: (saved: AdminLocationRow) => void = () => {};
		const desk = deskWith(() => new Promise((resolve) => (finish = resolve)));
		await desk.load();

		const saving = desk.apply('mika', { kind: 'pin', lat: 10.344, lng: 123.911 });
		expect(desk.rows[0]).toMatchObject({ exactLat: 10.344, location: null });
		expect(desk.isSaving('mika')).toBe(true);

		finish({ ...row, exactLat: 10.344, exactLng: 123.911, location: { lat: 10.347, lng: 123.913, area: 'Banilad' } });
		await saving;

		expect(desk.rows[0].location?.area).toBe('Banilad');
		expect(desk.message).toEqual({ tone: 'saved', text: 'MikaElf is pinned. Visitors see: around Banilad.' });
		expect(desk.isSaving('mika')).toBe(false);
	});

	it('puts the row back and says why when the server says no', async () => {
		const desk = deskWith(async () => {
			throw new ApiProblem(400, ['That pin is outside Metro Cebu.'], 'refused');
		});
		await desk.load();

		const ok = await desk.apply('mika', { kind: 'house' });

		expect(ok).toBe(false);
		expect(desk.rows[0]).toEqual(row);
		expect(desk.message).toEqual({
			tone: 'problem',
			text: 'That pin is outside Metro Cebu. MikaElf is back where they were.'
		});
	});

	it('finds people by tag, name or area', async () => {
		const desk = deskWith(async () => row);
		await desk.load();

		desk.query = 'mabolo';
		expect(desk.visibleRows).toHaveLength(1);
		desk.query = 'nobody';
		expect(desk.visibleRows).toHaveLength(0);
	});
});
