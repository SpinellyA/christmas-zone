/** Small key/value store in the browser. Reads return null when storage is unavailable. */
export interface BrowserStorage {
	get(key: string): string | null;
	set(key: string, value: string): void;
	remove(key: string): void;
}

/**
 * localStorage, wrapped so private browsing, blocked storage or prerendering on the server
 * behave as if nothing was saved instead of throwing.
 */
export const localBrowserStorage: BrowserStorage = {
	get(key) {
		try {
			return globalThis.localStorage?.getItem(key) ?? null;
		} catch {
			return null;
		}
	},
	set(key, value) {
		try {
			globalThis.localStorage?.setItem(key, value);
		} catch {
			// Storage blocked: the choice just won't survive a refresh.
		}
	},
	remove(key) {
		try {
			globalThis.localStorage?.removeItem(key);
		} catch {
			// Storage blocked: nothing to remove.
		}
	}
};

/** An in-memory store for tests. */
export function createMemoryStorage(initial: Record<string, string> = {}): BrowserStorage {
	const values = new Map(Object.entries(initial));
	return {
		get: (key) => values.get(key) ?? null,
		set: (key, value) => void values.set(key, value),
		remove: (key) => void values.delete(key)
	};
}
