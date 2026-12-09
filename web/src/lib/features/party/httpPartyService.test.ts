import { describe, expect, it } from 'vitest';
import { HttpInfoService } from '#lib/features/info/httpInfoService.ts';
import { HttpVenueService } from '#lib/features/location/httpVenueService.ts';
import { venueSeed } from '#lib/features/location/venueSeed.ts';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
import { fakeAnswer, fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import { HttpPartyService, type PartyDetailsDto } from './httpPartyService.ts';
import { partySeed } from './partySeed.ts';

/** The party seed as the API sends it (times in UTC text). */
const partyDto: PartyDetailsDto = {
	name: 'TheChristmasZone 2026',
	shortName: 'TCZ',
	tagline: 'One night. Twelve friends. Zero chill.',
	startsAt: '2026-12-26T11:00:00+00:00',
	endsAt: '2026-12-26T19:00:00+00:00',
	isDateConfirmed: true,
	secretSantaDrawOn: '2026-12-09T12:00:00+00:00',
	wishlistLocksOn: '2026-12-09T12:00:00+00:00',
	giftsDueAt: '2026-12-26T14:30:00+00:00',
	exchangeAt: '2026-12-26T14:45:00+00:00',
	awardsRevealAt: '2026-12-26T15:30:00+00:00',
	giftBudget: partySeed.giftBudget,
	secretSantaRules: partySeed.secretSantaRules
};

const apiWith = (routes: Record<string, unknown>) =>
	new ApiClient('http://localhost:5300', fakeFetch(routes));

describe('HttpPartyService', () => {
	it('turns the API times back into the same instants as the seed', async () => {
		const details = await new HttpPartyService(apiWith({ '/api/party': partyDto })).getDetails();

		expect(details).toEqual(partySeed);
	});

	it('the Host moves the party with PUT /api/admin/party/dates (UTC text), and pages hear about it', async () => {
		const moved = { ...partyDto, startsAt: '2026-12-27T11:00:00+00:00', endsAt: '2026-12-27T18:00:00+00:00' };
		const fetch = fakeFetch({ 'PUT /api/admin/party/dates': moved });
		const service = new HttpPartyService(new ApiClient('http://localhost:5300', fetch));
		let changed = 0;
		service.onChanged(() => changed++);

		const details = await service.setDates(Date.UTC(2026, 11, 27, 11), Date.UTC(2026, 11, 27, 18));
		service.receiveRemoteChange();

		expect(fetch.requests[0]).toMatchObject({
			method: 'PUT',
			body: { startsAt: '2026-12-27T11:00:00.000Z', endsAt: '2026-12-27T18:00:00.000Z' }
		});
		expect(details.startsAt).toBe(Date.UTC(2026, 11, 27, 11));
		expect(changed).toBe(2);
	});

	it('a 409 (an event would start after the end) comes back in the API words', async () => {
		const message = '"Secret Santa exchange" would start after the party ends. Move it earlier first.';
		const fetch = fakeFetch({
			'PUT /api/admin/party/dates': fakeAnswer(409, { errors: { generalErrors: [message] } })
		});

		const error = await new HttpPartyService(new ApiClient('http://localhost:5300', fetch))
			.setDates(0, 1)
			.catch((e: unknown) => e);

		expect(problemMessageOf(error)).toBe(message);
	});
});

describe('HttpVenueService', () => {
	it('reads the venue as is', async () => {
		const venue = await new HttpVenueService(apiWith({ '/api/venue': venueSeed })).getVenue();

		expect(venue).toEqual(venueSeed);
	});

	it('reads the public basics from their own route', async () => {
		const basics = await new HttpVenueService(
			apiWith({ '/api/venue/basics': { name: 'The TCZ House', address: venueSeed.address } })
		).getBasics();

		expect(basics).toEqual({ name: 'The TCZ House', address: venueSeed.address });
	});
});

describe('HttpInfoService', () => {
	it('reads sections and the FAQ from their own routes', async () => {
		const service = new HttpInfoService(
			apiWith({
				'/api/info/sections': [
					{ title: 'Dress code', icon: 'shirt', headline: 'Frost & Flannel.', points: ['Flannel.'] }
				],
				'/api/info/faq': [{ question: 'When?', answer: 'Dec 26.' }]
			})
		);

		const [sections, faq] = await Promise.all([service.getSections(), service.getFaq()]);

		expect(sections[0].headline).toBe('Frost & Flannel.');
		expect(faq).toEqual([{ question: 'When?', answer: 'Dec 26.' }]);
	});

	it('reads the public dress code headline for the landing page', async () => {
		const service = new HttpInfoService(
			apiWith({ '/api/info/dress-code': { headline: 'Frost & Flannel.' } })
		);

		expect(await service.getDressCode()).toBe('Frost & Flannel.');
	});
});
