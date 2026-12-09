import type { Participant } from '#lib/features/participants/participant.ts';
import type { StoredSession } from '#lib/shared/http/sessionTokenStore.ts';

/** How joining with an invite link + code, or signing back in with tag + code, went. */
export type SignInResult =
	/**
	 * In. `session` is the API token to keep; it's null on the mock data, which has no API.
	 * `isHost` comes from the API (the Host is a hidden flag, never on the guest list).
	 */
	| {
			readonly outcome: 'signed-in';
			readonly viewer: Participant;
			readonly isHost: boolean;
			readonly session: StoredSession | null;
	  }
	/** The tag and code don't match (or the code is wrong for this link). Nobody is told which part was wrong. */
	| { readonly outcome: 'wrong-code' }
	/**
	 * Too many wrong codes: this person is locked for a while (or this device is sending too many).
	 * `retryAfterSeconds` is the API's `Retry-After`, or null when it didn't say.
	 */
	| { readonly outcome: 'locked-out'; readonly retryAfterSeconds: number | null }
	/** The invite link doesn't match anyone (mistyped, or the Host made a new one). */
	| { readonly outcome: 'unknown-invite' };
