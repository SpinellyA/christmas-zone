import { newId } from '#lib/shared/ids/newId.ts';
import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { Announcement, AnnouncementTag } from './announcement.ts';

/** Every tag, in the order the Host's picker lists them. */
export const announcementTags: readonly AnnouncementTag[] = [
	'Info',
	'Game',
	'Food',
	'Santa',
	'Breaking'
];

/** What the Host has typed into "Post an announcement" so far. */
export interface AnnouncementDraft {
	readonly tag: AnnouncementTag;
	readonly title: string;
	readonly body: string;
	readonly isPinned: boolean;
}

export function canPost(draft: AnnouncementDraft): boolean {
	return draft.title.trim().length > 0 && draft.body.trim().length > 0;
}

/** The announcement to post, stamped with the party clock; null while the title or message is empty. */
export function announcementFrom(
	draft: AnnouncementDraft,
	authorSlug: string,
	postedAt: Instant
): Announcement | null {
	if (!canPost(draft)) {
		return null;
	}
	return {
		id: newId(),
		postedAt,
		tag: draft.tag,
		isPinned: draft.isPinned,
		title: draft.title.trim(),
		body: draft.body.trim(),
		authorSlug
	};
}
