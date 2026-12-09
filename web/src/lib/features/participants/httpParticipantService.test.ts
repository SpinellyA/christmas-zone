import { describe, expect, it } from 'vitest';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import { HttpParticipantService, type ParticipantDto } from './httpParticipantService.ts';

const mikaDto: ParticipantDto = {
	slug: 'mika',
	tag: 'Mika',
	fullName: 'Mock Mika',
	photoUrl: '/api/participants/mika/photo?v=4234a223e75e2cf9',
	status: 'Joined',
	joinedAt: '2026-12-06T10:00:00+00:00',
	color: '#33D6F0'
};
const kaiDto: ParticipantDto = {
	slug: 'kai',
	tag: 'Kai',
	fullName: 'Kiosk Kai',
	photoUrl: null,
	status: 'Invited',
	joinedAt: null,
	color: '#d65cff'
};

function serviceWith(routes: Record<string, unknown>) {
	const fetch = fakeFetch(routes);
	const service = new HttpParticipantService(new ApiClient('http://localhost:5300/', fetch));
	return { service, fetch };
}

describe('HttpParticipantService', () => {
	it('reads the guest list in invite order, with photos on the API and times as instants', async () => {
		const { service } = serviceWith({ '/api/participants': [mikaDto, kaiDto] });

		const [mika, kai] = await service.getAll();

		expect(mika).toEqual({
			slug: 'mika',
			tag: 'Mika',
			fullName: 'Mock Mika',
			photoUrl: 'http://localhost:5300/api/participants/mika/photo?v=4234a223e75e2cf9',
			status: 'Joined',
			joinedAt: Date.UTC(2026, 11, 6, 10, 0),
			color: '#33d6f0',
			livesAtHouse: false,
			location: null
		});
		expect(kai).toMatchObject({ status: 'Invited', photoUrl: null, joinedAt: null });
	});

	it('reads the public (blurred) location and the House flag, and never a location for House residents', async () => {
		const { service } = serviceWith({
			'/api/participants': [
				{ ...mikaDto, livesAtHouse: false, location: { lat: 10.3452, lng: 123.9128, area: 'Banilad' } },
				{ ...kaiDto, livesAtHouse: true, location: { lat: 10.3, lng: 123.9, area: 'Lahug' } }
			]
		});

		const [mika, kai] = await service.getAll();

		expect(mika.location).toEqual({ lat: 10.3452, lng: 123.9128, area: 'Banilad' });
		expect(mika.livesAtHouse).toBe(false);
		expect(kai).toMatchObject({ livesAtHouse: true, location: null });
	});

	it('finds one person by slug', async () => {
		const { service, fetch } = serviceWith({ '/api/participants/mika': mikaDto });

		const mika = await service.getBySlug('mika');

		expect(mika?.fullName).toBe('Mock Mika');
		expect(fetch.requestedUrls).toEqual(['http://localhost:5300/api/participants/mika']);
	});

	it('gives null for an unknown slug', async () => {
		const { service } = serviceWith({});

		expect(await service.getBySlug('nobody')).toBeNull();
	});

	it('a live "guests changed" tells the pages that follow the list', () => {
		const { service } = serviceWith({});
		let changed = 0;
		const stop = service.onChanged(() => changed++);

		service.receiveRemoteChange();
		stop();
		service.receiveRemoteChange();

		expect(changed).toBe(1);
	});
});
