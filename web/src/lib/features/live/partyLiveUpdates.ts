import type { SessionTokenStore } from '#lib/shared/http/sessionTokenStore.ts';
import type { LiveConnection, LiveConnectionFactory } from './liveConnection.ts';
import type { LiveEventHandlers } from './liveEventHandlers.ts';
import { liveRetryDelay } from './liveRetryDelay.ts';

/**
 * Keeps this device connected to the API's live-update hub while it has a session (a friend's or the TV's),
 * and passes each message on to the services (see `liveEventHandlers.ts`), so open pages update by themselves.
 *
 * - It follows the session: it connects on sign-in, reconnects as the new person when the session changes
 *   (e.g. the Host hands the screen to Party Mode), and disconnects on sign-out.
 * - A dropped connection comes back by itself, waiting a little longer after each failed try (`liveRetryDelay`).
 * - If the API answers 401 (the session expired, or the Host reset this friend's code), it forgets the
 *   session, which signs this device out and sends it to /join, and stops.
 *
 * API mode only: on the mock data there's nothing to connect to, so it's never created.
 */
export class PartyLiveUpdates {
	readonly #connect: LiveConnectionFactory;
	readonly #sessions: SessionTokenStore;
	readonly #handlers: LiveEventHandlers;
	/** The session token we're connected (or connecting) with; null when we shouldn't be connected. */
	#token: string | null = null;
	#connection: LiveConnection | null = null;
	#failedStarts = 0;
	#retryTimer: ReturnType<typeof setTimeout> | undefined;

	constructor(connect: LiveConnectionFactory, sessions: SessionTokenStore, handlers: LiveEventHandlers) {
		this.#connect = connect;
		this.#sessions = sessions;
		this.#handlers = handlers;
		sessions.onChanged(() => void this.sync());
	}

	/** True while there's a session to stay connected for (connected, or about to be). */
	get isActive(): boolean {
		return this.#token !== null;
	}

	/**
	 * Connects if this device has a session and isn't connected with it yet; disconnects if it has none.
	 * Safe to call any time: the root layout calls it once, and every session change calls it again.
	 */
	async sync(): Promise<void> {
		const token = this.#sessions.accessToken;
		if (token === this.#token) {
			return;
		}

		// Let go of the old connection first. Everything here changes before the first `await`, so a second
		// call while this one is still busy sees the new state.
		const previous = this.#connection;
		this.#token = token;
		this.#connection = null;
		this.#failedStarts = 0;
		clearTimeout(this.#retryTimer);
		await previous?.stop();

		if (token !== null && this.#token === token) {
			await this.#open(token);
		}
	}

	async #open(token: string): Promise<void> {
		const connection = await this.#connect({
			accessToken: () => this.#sessions.accessToken ?? '',
			// Forgetting the session raises `onChanged`, which disconnects us (and signs this device out).
			onUnauthorized: () => this.#sessions.reject(),
			retryDelay: (attempt) => (this.#sessions.accessToken === null ? null : liveRetryDelay(attempt))
		});
		if (this.#token !== token) {
			return; // signed out (or someone else signed in) while the library was loading
		}

		for (const [event, handle] of Object.entries(this.#handlers.byEvent)) {
			connection.on(event, handle);
		}
		connection.onreconnected(() => this.#handlers.catchUp());
		connection.onclose(() => this.#lost(connection, token));
		this.#connection = connection;

		try {
			await connection.start();
			this.#failedStarts = 0;
		} catch {
			this.#lost(connection, token);
		}
	}

	/** The connection failed to start, or closed for good: try again later, unless we've moved on since. */
	#lost(connection: LiveConnection, token: string): void {
		if (this.#connection !== connection || this.#token !== token) {
			return; // we stopped it on purpose
		}
		this.#connection = null;
		const delay = liveRetryDelay(++this.#failedStarts);
		this.#retryTimer = setTimeout(() => {
			if (this.#token === token && this.#connection === null) {
				void this.#open(token);
			}
		}, delay);
	}
}
