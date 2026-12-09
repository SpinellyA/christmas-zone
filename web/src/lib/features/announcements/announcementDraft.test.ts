import { describe, expect, it } from 'vitest';
import { partyNightAt } from '#lib/features/party/partyNight.ts';
import type { Announcement } from './announcement.ts';
import { announcementFrom, canPost } from './announcementDraft.ts';
import { createAnnouncementSeed } from './announcementSeed.ts';
import { newestAnnouncement } from './newestAnnouncement.ts';

describe('Posting an announcement', () => {
	const draft = {
		tag: 'Food' as const,
		title: '  Pizza is here ',
		body: 'Kitchen. Now.',
		isPinned: false
	};

	it('needs a title and a message', () => {
		expect(canPost(draft)).toBe(true);
		expect(canPost({ ...draft, body: '   ' })).toBe(false);
		expect(announcementFrom({ ...draft, title: '' }, 'andi', 0)).toBeNull();
	});

	it('is trimmed and stamped with the party clock', () => {
		const at = partyNightAt(22, 0);
		const announcement = announcementFrom(draft, 'andi', at)!;

		expect(announcement.title).toBe('Pizza is here');
		expect(announcement.postedAt).toBe(at);
		expect(announcement.authorSlug).toBe('andi');
	});
});

describe('newestAnnouncement', () => {
	it('picks the latest post, even when an older one is pinned', () => {
		const newest = newestAnnouncement(createAnnouncementSeed());

		expect(newest?.title).toBe('Wrap Battle starts NOW');
	});

	it('is null for an empty feed', () => {
		expect(newestAnnouncement([] as Announcement[])).toBeNull();
	});
});
