import type { StoredSession } from '#lib/shared/http/sessionTokenStore.ts';

/** Gets a Party Mode session for the TV (API only: on the mock data there's nothing to sign in to). */
export interface DisplaySessionService {
	/** Host only. A short-lived session that reads only what Party Mode shows. */
	create(): Promise<StoredSession>;
}
