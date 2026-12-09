import { describe, expect, it } from 'vitest';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { ApiProblem, problemMessageOf } from '#lib/shared/http/apiProblem.ts';
import { fakeAnswer, fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import { at } from '#lib/shared/time/partyTime.ts';
import { eventFormErrorsFrom } from './eventFormErrors.ts';
import type { EventRequest } from './eventRequest.ts';
import { HttpEventService, type EventDto } from './httpEventService.ts';

const BASE = 'http://localhost:5300';

const tekken: EventDto = {
	slug: 'tekken-tournament',
	title: 'Tekken Tournament',
	type: 'Tournament',
	startsAt: '2026-12-26T13:45:00Z',
	endsAt: '2026-12-26T14:45:00Z',
	startOffsetMinutes: 165,
	durationMinutes: 60,
	where: 'Living room TV',
	hostSlug: null,
	agenda: 'Single elimination.',
	rules: [],
	format: 'Solo',
	teams: [],
	scoring: 'Tournament',
	whatToBring: null,
	sortOrder: 6,
	results: {
		recordedAt: '2026-12-26T14:40:00Z',
		placements: [{ place: 1, participantSlugs: ['sam'], teamName: null }]
	},
	bracket: null
};

const request: EventRequest = {
	title: 'Karaoke',
	type: 'Game',
	startsAt: at(2026, 12, 27, 1, 0),
	durationMinutes: 30,
	where: null,
	hostSlug: 'mika',
	agenda: '',
	rules: ['Sing'],
	format: 'Solo',
	teams: [],
	scoring: 'Podium',
	whatToBring: null
};

function service(routes: Record<string, unknown>) {
	const fetch = fakeFetch(routes);
	return { fetch, events: new HttpEventService(new ApiClient(BASE, fetch)) };
}

const calls = (fetch: ReturnType<typeof fakeFetch>) =>
	fetch.requests.map((r) => [r.method, new URL(r.url).pathname, r.body]);

describe('HttpEventService', () => {
	it('reads the program, turning times into instants and leaving a missing team name off', async () => {
		const { events } = service({ '/api/events': [tekken] });

		const [event] = await events.getEvents();

		expect(event.startsAt).toBe(at(2026, 12, 26, 21, 45));
		expect(event.results).toEqual({
			recordedAt: at(2026, 12, 26, 22, 40),
			placements: [{ place: 1, participantSlugs: ['sam'] }]
		});
	});

	it('an unknown event is null, not an error', async () => {
		const { events } = service({});

		expect(await events.getEvent('nope')).toBeNull();
	});

	it("the Host's writes go to /api/admin/events/... with the start as UTC text", async () => {
		const { fetch, events } = service({
			'POST /api/admin/events': fakeAnswer(201, tekken),
			'PUT /api/admin/events/karaoke': tekken,
			'PUT /api/admin/events/order': [tekken],
			'PUT /api/admin/events/tekken-tournament/results': tekken,
			'PUT /api/admin/events/tekken-tournament/bracket/entrants': tekken,
			'PUT /api/admin/events/tekken-tournament/bracket/matches/r1m2': tekken
		});

		await events.create(request);
		await events.update('karaoke', request);
		await events.reorder(['tekken-tournament']);
		await events.recordResults('tekken-tournament', [{ place: 1, participantSlugs: ['sam'] }]);
		await events.setEntrants('tekken-tournament', ['sam', 'mika']);
		await events.recordMatchWinner('tekken-tournament', 'r1m2', null);

		expect(calls(fetch)).toEqual([
			['POST', '/api/admin/events', { ...request, startsAt: '2026-12-26T17:00:00.000Z' }],
			['PUT', '/api/admin/events/karaoke', { ...request, startsAt: '2026-12-26T17:00:00.000Z' }],
			['PUT', '/api/admin/events/order', { slugs: ['tekken-tournament'] }],
			[
				'PUT',
				'/api/admin/events/tekken-tournament/results',
				{ placements: [{ place: 1, participantSlugs: ['sam'], teamName: null }] }
			],
			['PUT', '/api/admin/events/tekken-tournament/bracket/entrants', { participantSlugs: ['sam', 'mika'] }],
			['PUT', '/api/admin/events/tekken-tournament/bracket/matches/r1m2', { winnerSlug: null }]
		]);
	});

	it('removing an event or its result is a DELETE with no body and no JSON content type', async () => {
		const { fetch, events } = service({
			'DELETE /api/admin/events/karaoke': fakeAnswer(204),
			'DELETE /api/admin/events/karaoke/results': fakeAnswer(204)
		});

		await events.remove('karaoke');
		await events.clearResults('karaoke');

		for (const sent of fetch.requests) {
			expect(sent.method).toBe('DELETE');
			expect(sent.body).toBeNull();
			expect(sent.headers).not.toHaveProperty('Content-Type');
		}
	});

	it('every write tells the program pages to read again, and so do live updates', async () => {
		const { events } = service({ 'POST /api/admin/events': fakeAnswer(201, tekken) });
		let changed = 0;
		events.onChanged(() => changed++);

		await events.create(request);
		events.receiveRemoteChange();

		expect(changed).toBe(2);
	});

	it('a refused form comes back with its messages placed on the fields', async () => {
		const { events } = service({
			'POST /api/admin/events': fakeAnswer(400, {
				statusCode: 400,
				message: 'One or more errors occurred!',
				errors: {
					title: ['Give the event a title.'],
					generalErrors: ['Events have to start during the party, between its start and its end.']
				}
			})
		});

		const error = await events.create(request).catch((e: unknown) => e);

		expect(error).toBeInstanceOf(ApiProblem);
		expect(eventFormErrorsFrom(error)).toEqual({
			title: 'Give the event a title.',
			start: 'Events have to start during the party, between its start and its end.'
		});
	});

	it('a bracket refusal (a bye) is a 409 in the API words', async () => {
		const message = 'That match is a bye: the player goes through without playing.';
		const { events } = service({
			'PUT /api/admin/events/tekken-tournament/bracket/matches/r1m1': fakeAnswer(409, {
				errors: { generalErrors: [message] }
			})
		});

		const error = await events.recordMatchWinner('tekken-tournament', 'r1m1', 'dex').catch((e: unknown) => e);

		expect(problemMessageOf(error)).toBe(message);
	});
});
