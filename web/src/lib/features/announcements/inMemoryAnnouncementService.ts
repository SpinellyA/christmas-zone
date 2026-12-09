import { EventSource } from '#lib/shared/events/eventSource.ts';
import type { Announcement } from './announcement.ts';
import { createAnnouncementSeed } from './announcementSeed.ts';
import type { AnnouncementService } from './announcementService.ts';

export class InMemoryAnnouncementService implements AnnouncementService {
	readonly #announcements: Announcement[] = createAnnouncementSeed();
	readonly #posted = new EventSource<Announcement>();

	async getFeed() {
		return [...this.#announcements].sort(
			(a, b) => Number(b.isPinned) - Number(a.isPinned) || b.postedAt - a.postedAt
		);
	}

	async post(announcement: Announcement) {
		this.#announcements.push(announcement);
		this.#posted.raise(announcement);
	}

	onPosted(listener: (announcement: Announcement) => void) {
		return this.#posted.listen(listener);
	}
}
