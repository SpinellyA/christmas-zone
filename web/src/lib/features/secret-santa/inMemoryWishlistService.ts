import { refusal } from '#lib/shared/http/refusal.ts';
import { WISHLISTS_LOCKED } from './santaStatus.ts';
import type { WishlistItem } from './wishlistItem.ts';
import { createWishlistSeed } from './wishlistSeed.ts';
import type { WishlistService } from './wishlistService.ts';

/** The mock wishlists. Like the API, they refuse changes (409) once the names are drawn. */
export class InMemoryWishlistService implements WishlistService {
	readonly #wishlists = createWishlistSeed();
	readonly #isLocked: () => Promise<boolean>;

	constructor(isLocked: () => Promise<boolean> = async () => false) {
		this.#isLocked = isLocked;
	}

	async get(participantSlug: string) {
		return [...this.#listFor(participantSlug)];
	}

	async getAllAnonymously() {
		return [...this.#wishlists.values()]
			.filter((list) => list.length > 0)
			.map((list) => [...list])
			.sort(() => Math.random() - 0.5);
	}

	async add(participantSlug: string, item: WishlistItem) {
		await this.#refuseWhileLocked();
		this.#listFor(participantSlug).push(item);
	}

	async update(participantSlug: string, item: WishlistItem) {
		await this.#refuseWhileLocked();
		const list = this.#listFor(participantSlug);
		const index = list.findIndex((existing) => existing.id === item.id);
		if (index >= 0) {
			list[index] = item;
		}
	}

	async remove(participantSlug: string, itemId: string) {
		await this.#refuseWhileLocked();
		this.#wishlists.set(
			participantSlug,
			this.#listFor(participantSlug).filter((item) => item.id !== itemId)
		);
	}

	async #refuseWhileLocked(): Promise<void> {
		if (await this.#isLocked()) {
			throw refusal(409, WISHLISTS_LOCKED);
		}
	}

	#listFor(participantSlug: string): WishlistItem[] {
		let list = this.#wishlists.get(participantSlug);
		if (!list) {
			list = [];
			this.#wishlists.set(participantSlug, list);
		}
		return list;
	}
}
