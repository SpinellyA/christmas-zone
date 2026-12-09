import type { Instant } from '#lib/shared/time/partyTime.ts';

export type AnnouncementTag = 'Info' | 'Game' | 'Food' | 'Santa' | 'Breaking';

export interface Announcement {
	readonly id: string;
	readonly postedAt: Instant;
	readonly tag: AnnouncementTag;
	readonly isPinned: boolean;
	readonly title: string;
	readonly body: string;
	readonly authorSlug: string;
}
