import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { SantaPairing } from './santaPairing.ts';
import type { SantaStatus } from './santaStatus.ts';
import type { SecretSantaState } from './secretSantaState.ts';

export interface SecretSantaService {
	/** The state, the draw date, why the draw is held up (if it is) and whether wishlists are locked. */
	getStatus(): Promise<SantaStatus>;
	getState(): Promise<SecretSantaState>;
	/** Host only: override the state (Drawn/Revealed need a draw first). */
	setState(state: SecretSantaState): Promise<void>;
	/** Host only: draw now (or redraw). Locks wishlists. */
	draw(): Promise<void>;
	/** Host only: when the names are drawn automatically. Has to be before the party starts. */
	setDrawDate(drawAt: Instant): Promise<SantaStatus>;
	/** Who this giver buys for. Null before the draw. With the API it's always the signed-in friend's own match. */
	getReceiverSlug(giverSlug: string): Promise<string | null>;
	/** The full draw. Only shown to people once the state is Revealed. */
	getPairings(): Promise<readonly SantaPairing[]>;
	/** Host only: who buys for whom, before the reveal too. Empty until names have been drawn. */
	getMatchesAsHost(): Promise<readonly SantaPairing[]>;
	/** Called after every state or date change. Returns a function that stops listening. */
	onStateChanged(listener: () => void): () => void;
}
