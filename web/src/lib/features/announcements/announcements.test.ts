import { describe, expect, it } from 'vitest';
import { DemoPartyClock } from '#lib/features/clock/demoPartyClock.ts';
import { partyNightAt } from '#lib/features/party/partyNight.ts';
import { ManualTimeProvider } from '#lib/shared/time/manualTimeProvider.ts';
import type { Announcement } from './announcement.ts';
import { AnnouncementSimulator } from './announcementSimulator.ts';
import { InMemoryAnnouncementService } from './inMemoryAnnouncementService.ts';

describe('InMemoryAnnouncementService', () => {
	it('feed puts pinned first, then newest first', async () => {
		const feed = await new InMemoryAnnouncementService().getFeed();

		expect(feed[0].isPinned).toBe(true);
		expect(feed[0].title.startsWith('Save the date')).toBe(true);
		expect(feed[1].title).toBe('Wrap Battle starts NOW');
		const unpinned = feed.slice(1).map((a) => a.postedAt);
		expect(unpinned).toEqual([...unpinned].sort((a, b) => b - a));
	});

	it('posting raises the event and adds to the feed', async () => {
		const service = new InMemoryAnnouncementService();
		let received: Announcement | null = null;
		service.onPosted((a) => (received = a));
		const announcement: Announcement = {
			id: 'pizza',
			postedAt: partyNightAt(22, 0),
			tag: 'Food',
			isPinned: false,
			title: 'Pizza',
			body: "It's here.",
			authorSlug: 'drew'
		};

		await service.post(announcement);

		expect(received).toBe(announcement);
		expect(await service.getFeed()).toContain(announcement);
	});

	it('simulator stamps announcements with the party clock', async () => {
		const service = new InMemoryAnnouncementService();
		const clock = new DemoPartyClock(new ManualTimeProvider(0));
		clock.usePreset('MidParty');

		const first = await new AnnouncementSimulator(service, clock).simulate();

		expect(first.tag).toBe('Breaking');
		expect(first.postedAt).toBe(partyNightAt(21, 55));
	});
});
