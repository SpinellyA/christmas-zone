import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { SecretSantaState } from './secretSantaState.ts';

/** Where the draw is (`GET /api/secret-santa/state`). Says nothing about who has whom. */
export interface SantaStatus {
	readonly state: SecretSantaState;
	/** When the names are drawn automatically (and wishlists lock). */
	readonly drawAt: Instant;
	/** Why the draw date has passed with nothing drawn (fewer than three joined); null otherwise. */
	readonly drawBlockedReason: string | null;
	/** True once the names are drawn. */
	readonly wishlistsLocked: boolean;
}

export const WISHLISTS_LOCKED = 'Wishlists are locked. No more edits; happy shopping.';
export const DRAW_BEFORE_PARTY = 'The draw has to happen before the party starts.';
export const DRAW_NEEDS_THREE = 'The draw needs at least 3 people who have joined.';
export const ALREADY_REVEALED =
	'The circle is already revealed. Set it back to Drawn before drawing again.';
export const DRAW_FIRST = 'Draw the names first. There are no matches to show yet.';
export const DRAW_BLOCKED_NEEDS_THREE =
	'The draw date has passed, but the draw needs at least 3 people who have joined. It runs as soon as there are 3.';
