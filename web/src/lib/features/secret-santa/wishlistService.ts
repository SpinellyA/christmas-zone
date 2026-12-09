import type { WishlistItem } from './wishlistItem.ts';

export interface WishlistService {
	get(participantSlug: string): Promise<readonly WishlistItem[]>;
	add(participantSlug: string, item: WishlistItem): Promise<void>;
	update(participantSlug: string, item: WishlistItem): Promise<void>;
	remove(participantSlug: string, itemId: string): Promise<void>;
}
