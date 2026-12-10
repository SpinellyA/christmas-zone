import type { WishlistItem } from './wishlistItem.ts';

export interface WishlistService {
	/** Host only: everyone's wishlists in a random order, without saying whose each one is. */
	getAllAnonymously(): Promise<readonly (readonly WishlistItem[])[]>;
	get(participantSlug: string): Promise<readonly WishlistItem[]>;
	add(participantSlug: string, item: WishlistItem): Promise<void>;
	update(participantSlug: string, item: WishlistItem): Promise<void>;
	remove(participantSlug: string, itemId: string): Promise<void>;
}
