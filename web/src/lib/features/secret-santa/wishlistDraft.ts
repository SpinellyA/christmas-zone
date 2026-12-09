import { newId } from '#lib/shared/ids/newId.ts';
import type { WishlistItem } from './wishlistItem.ts';

/** What's typed into the wishlist form. */
export interface WishlistDraft {
	readonly title: string;
	readonly note: string;
	readonly priceHint: string;
}

export const emptyWishlistDraft: WishlistDraft = { title: '', note: '', priceHint: '' };

export function draftOf(item: WishlistItem): WishlistDraft {
	return { title: item.title, note: item.note ?? '', priceHint: item.priceHint ?? '' };
}

/**
 * The wishlist item to save: trimmed, with blank optional fields left out.
 * Keeps `existingId` when editing. Null while the title is empty.
 */
export function wishlistItemFrom(draft: WishlistDraft, existingId?: string): WishlistItem | null {
	const title = draft.title.trim();
	if (!title) {
		return null;
	}
	const note = draft.note.trim();
	const priceHint = draft.priceHint.trim();
	return {
		id: existingId ?? newId(),
		title,
		...(note ? { note } : {}),
		...(priceHint ? { priceHint } : {})
	};
}
