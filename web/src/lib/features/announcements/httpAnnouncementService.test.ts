import { describe, expect, it } from 'vitest';
import { partyNightAt } from '#lib/features/party/partyNight.ts';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
import { fakeAnswer, fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import type { Announcement } from './announcement.ts';
import { HttpAnnouncementService, type AnnouncementDto } from './httpAnnouncementService.ts';

const feedDto: AnnouncementDto[] = [
	{
		id: 'save-the-date',
		postedAt: '2026-11-25T02:00:00+00:00',
		tag: 'Info',
		isPinned: true,
		title: 'Save the date: Dec 26',
		body: 'TheChristmasZone 2026 is on!',
		authorSlug: 'andi'
	},
	{
		id: 'wrap-battle',
		postedAt: '2026-12-26T13:50:00+00:00',
		tag: 'Breaking',
		isPinned: false,
		title: 'Wrap Battle starts NOW',
		body: 'Grab a partner.',
		authorSlug: 'sam'
	}
];

const newService = () =>
	new HttpAnnouncementService(
		new ApiClient('http://localhost:5300', fakeFetch({ '/api/announcements': feedDto }))
	);

describe('HttpAnnouncementService', () => {
	it('reads the feed with times as instants', async () => {
		const feed = await newService().getFeed();

		expect(feed.map((a) => a.id)).toEqual(['save-the-date', 'wrap-battle']);
		expect(feed[1].postedAt).toBe(partyNightAt(21, 50));
	});

	it('posting sends the draft to the API and raises the server copy (its id, time and author)', async () => {
		const saved: AnnouncementDto = {
			id: 'server-id',
			postedAt: '2026-12-26T14:00:00+00:00',
			tag: 'Food',
			isPinned: false,
			title: 'Pizza',
			body: "It's here.",
			authorSlug: 'andi'
		};
		const fetch = fakeFetch({ 'POST /api/admin/announcements': fakeAnswer(201, saved) });
		const service = new HttpAnnouncementService(new ApiClient('http://localhost:5300', fetch));
		let received: Announcement | null = null;
		service.onPosted((a) => (received = a));

		await service.post({ ...pizzaDraft });

		expect(fetch.requests[0]).toMatchObject({
			method: 'POST',
			body: { tag: 'Food', title: 'Pizza', body: "It's here.", isPinned: false }
		});
		expect(received).toEqual({ ...saved, postedAt: partyNightAt(22, 0) });
	});

	it('a refused post throws the API message and raises nothing', async () => {
		const fetch = fakeFetch({
			'POST /api/admin/announcements': fakeAnswer(400, {
				statusCode: 400,
				message: 'One or more errors occurred!',
				errors: { title: ['Add a title and a message first.'] }
			})
		});
		const service = new HttpAnnouncementService(new ApiClient('http://localhost:5300', fetch));
		let raised = false;
		service.onPosted(() => (raised = true));

		const error = await service.post({ ...pizzaDraft, title: '' }).catch((e: unknown) => e);

		expect(problemMessageOf(error)).toBe('Add a title and a message first.');
		expect(raised).toBe(false);
	});
});

const pizzaDraft: Announcement = {
	id: 'draft-id',
	postedAt: partyNightAt(21, 59),
	tag: 'Food',
	isPinned: false,
	title: 'Pizza',
	body: "It's here.",
	authorSlug: 'drew'
};
