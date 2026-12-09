import type { Announcement } from './announcement.ts';

/** The most recently posted announcement, pinned or not (what the TV shows). */
export function newestAnnouncement(feed: readonly Announcement[]): Announcement | null {
	return feed.reduce<Announcement | null>(
		(newest, candidate) =>
			newest === null || candidate.postedAt > newest.postedAt ? candidate : newest,
		null
	);
}
