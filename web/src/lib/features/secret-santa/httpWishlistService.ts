import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import { newId } from '#lib/shared/ids/newId.ts';
import type { WishlistItem } from './wishlistItem.ts';
import type { WishlistService } from './wishlistService.ts';

/** A wish as the API sends it: optional fields come as null. */
export interface WishlistItemDto {
	readonly id: string;
	readonly title: string;
	readonly note: string | null;
	readonly priceHint: string | null;
}

function wishlistItemFrom(dto: WishlistItemDto): WishlistItem {
	return {
		id: dto.id,
		title: dto.title,
		...(dto.note ? { note: dto.note } : {}),
		...(dto.priceHint ? { priceHint: dto.priceHint } : {})
	};
}

function bodyOf(item: WishlistItem) {
	return { title: item.title, note: item.note ?? null, priceHint: item.priceHint ?? null };
}

/**
 * Wishlists on the API. Reading `GET /api/wishlists/{slug}` works for your own list and your match's.
 * Changes go to `/api/my/wishlist`, which is always the signed-in friend's own list, so the `participantSlug`
 * the page passes is only used for reading. After the lock date the API refuses changes (409).
 */
export class HttpWishlistService implements WishlistService {
	readonly #api: ApiClient;

	constructor(api: ApiClient) {
		this.#api = api;
	}

	async get(participantSlug: string): Promise<readonly WishlistItem[]> {
		const dtos = await this.#api.getJson<WishlistItemDto[]>(
			`/api/wishlists/${encodeURIComponent(participantSlug)}`
		);
		return dtos.map(wishlistItemFrom);
	}

	/** The API leaves the ids out (they'd be something to trace), so the list gets throwaway ones. */
	async getAllAnonymously(): Promise<readonly (readonly WishlistItem[])[]> {
		const lists = await this.#api.getJson<Omit<WishlistItemDto, 'id'>[][]>('/api/admin/wishlists');
		return lists.map((list) => list.map((wish) => wishlistItemFrom({ ...wish, id: newId() })));
	}

	/** The server gives the wish its own id; the page reloads the list afterwards. */
	async add(_participantSlug: string, item: WishlistItem): Promise<void> {
		await this.#api.sendJson('POST', '/api/my/wishlist', bodyOf(item));
	}

	async update(_participantSlug: string, item: WishlistItem): Promise<void> {
		await this.#api.sendJson(
			'PUT',
			`/api/my/wishlist/${encodeURIComponent(item.id)}`,
			bodyOf(item)
		);
	}

	async remove(_participantSlug: string, itemId: string): Promise<void> {
		await this.#api.sendJson('DELETE', `/api/my/wishlist/${encodeURIComponent(itemId)}`);
	}
}
