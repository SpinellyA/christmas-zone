import type { BrowserStorage } from '#lib/shared/browser/browserStorage.ts';
import { EventSource } from '#lib/shared/events/eventSource.ts';

const STORAGE_KEY = 'tcz.session';

/**
 * A friend's session (from `POST /api/session`), or the TV's Party Mode session
 * (from `POST /api/admin/display-session`), which reads only what Party Mode shows.
 */
export type SessionKind = 'friend' | 'display';

/** What the API hands back to keep: the signed token, when it stops working, and whose it is. */
export interface StoredSession {
	readonly accessToken: string;
	/** Milliseconds since 1970 (UTC). */
	readonly expiresAt: number;
	/** Left out for a friend's session (sessions saved before stage 3 have none). */
	readonly kind?: SessionKind;
	/** True for the Host's own session (the API says so when they sign in). Only used to show Admin. */
	readonly isHost?: boolean;
}

/**
 * The API session token (a JWT) of whoever signed in on this device, kept in localStorage.
 * `ApiClient` sends it as `Authorization: Bearer ...` on every call, and calls `reject()` when the API
 * answers 401, which forgets the token and tells listeners (the viewer session, the page router).
 *
 * The site is static and the API is on another address, so a bearer token is simpler than cookies here.
 * Anything on this site's pages could read it; the site has no third-party scripts, and the token expires.
 */
export class SessionTokenStore {
	readonly #storage: BrowserStorage;
	readonly #now: () => number;
	readonly #rejected = new EventSource();
	readonly #changed = new EventSource();

	constructor(storage: BrowserStorage, now: () => number = () => Date.now()) {
		this.#storage = storage;
		this.#now = now;
	}

	/** The saved token, or null if there is none or it has expired. */
	get accessToken(): string | null {
		const saved = this.#read();
		return saved && saved.expiresAt > this.#now() ? saved.accessToken : null;
	}

	/** True while this device holds a valid Party Mode (TV) session rather than a friend's. */
	get isDisplay(): boolean {
		const saved = this.#read();
		return saved !== null && saved.expiresAt > this.#now() && saved.kind === 'display';
	}

	/**
	 * True while this device holds a valid session of the Host. It only decides whether Admin shows:
	 * the API checks the token itself on every Host route.
	 */
	get isHost(): boolean {
		const saved = this.#read();
		return saved !== null && saved.expiresAt > this.#now() && saved.isHost === true;
	}

	save(session: StoredSession): void {
		this.#storage.set(STORAGE_KEY, JSON.stringify(session));
		this.#changed.raise();
	}

	clear(): void {
		this.#storage.remove(STORAGE_KEY);
		this.#changed.raise();
	}

	/** The API refused the request (401): forget the token and let listeners react. */
	reject(): void {
		this.clear();
		this.#rejected.raise();
	}

	/** Called whenever the API refuses a request. Returns a function that stops listening. */
	onRejected(listener: () => void): () => void {
		return this.#rejected.listen(listener);
	}

	/**
	 * Called whenever this device's session changes: someone signs in or out, the TV takes over, or the API
	 * refuses the token. Returns a function that stops listening.
	 */
	onChanged(listener: () => void): () => void {
		return this.#changed.listen(listener);
	}

	#read(): StoredSession | null {
		const text = this.#storage.get(STORAGE_KEY);
		if (!text) {
			return null;
		}
		try {
			const parsed = JSON.parse(text) as Partial<StoredSession>;
			if (typeof parsed.accessToken !== 'string' || typeof parsed.expiresAt !== 'number') {
				return null;
			}
			return {
				accessToken: parsed.accessToken,
				expiresAt: parsed.expiresAt,
				kind: parsed.kind === 'display' ? 'display' : 'friend',
				isHost: parsed.isHost === true
			};
		} catch {
			return null; // Not ours, or damaged: treat as signed out.
		}
	}
}
