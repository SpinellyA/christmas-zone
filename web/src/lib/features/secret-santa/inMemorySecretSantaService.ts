import { EventSource } from '#lib/shared/events/eventSource.ts';
import { refusal } from '#lib/shared/http/refusal.ts';
import type { Instant } from '#lib/shared/time/partyTime.ts';
import {
	ALREADY_REVEALED,
	DRAW_BEFORE_PARTY,
	DRAW_BLOCKED_NEEDS_THREE,
	DRAW_FIRST,
	DRAW_NEEDS_THREE,
	type SantaStatus
} from './santaStatus.ts';
import type { SantaPairing } from './santaPairing.ts';
import { swapReceivers } from './santaSwapRules.ts';
import type { SecretSantaService } from './secretSantaService.ts';
import type { SecretSantaState } from './secretSantaState.ts';
import { secretSantaSeed } from './secretSantaSeed.ts';

/** What the mock draw reads from elsewhere: the clock, the party's times and how many have joined. */
export interface InMemorySantaDependencies {
	readonly now: () => Instant;
	readonly partyStartsAt: () => Instant;
	/** When the gift exchange starts: the circle is revealed then. */
	readonly exchangeAt: () => Instant;
	readonly joinedCount: () => Promise<number>;
	/** The draw date moved: the party details show it. */
	readonly onDrawDateChanged?: () => void;
}

/**
 * The mock Secret Santa, on the API's schedule: the names are drawn by themselves at the draw date (with at least
 * three joined) and the circle is revealed when the gift exchange starts. The Host's overrides stick, as on the API.
 * The draw itself is the fixed demo ring (Mika buys for Sky).
 */
export class InMemorySecretSantaService implements SecretSantaService {
	#drawAt: Instant;
	/** What the Host set by hand; null follows the schedule. */
	#override: SecretSantaState | null = null;
	/** Names have been drawn at some point (by the schedule or the Host), so there are matches to show. */
	#hasEverDrawn = false;
	/** The demo ring, plus any swaps since the last draw. */
	#pairs: readonly SantaPairing[] = secretSantaSeed;
	#drawNumber = 1;
	readonly #deps: InMemorySantaDependencies;
	readonly #stateChanged = new EventSource();

	constructor(deps: InMemorySantaDependencies, drawAt: Instant) {
		this.#deps = deps;
		this.#drawAt = drawAt;
	}

	get drawAt(): Instant {
		return this.#drawAt;
	}

	/** Who has whom, for the mock swap service. */
	get pairs(): readonly SantaPairing[] {
		return this.#pairs;
	}

	/** Goes up with every new draw, so old swap requests can be told apart. */
	get drawNumber(): number {
		return this.#drawNumber;
	}

	/** Two friends swapped matches. The swap service checked that it's allowed. */
	swap(firstSlug: string, secondSlug: string) {
		this.#pairs = swapReceivers(this.#pairs, firstSlug, secondSlug);
		this.announceChange();
	}

	announceChange() {
		this.#stateChanged.raise();
	}

	async getStatus(): Promise<SantaStatus> {
		const joined = await this.#deps.joinedCount();
		const state = this.#stateNow(joined);
		const blocked = state === 'NotDrawn' && this.#deps.now() >= this.#drawAt && joined < 3;
		return {
			state,
			drawAt: this.#drawAt,
			drawBlockedReason: blocked ? DRAW_BLOCKED_NEEDS_THREE : null,
			wishlistsLocked: state !== 'NotDrawn'
		};
	}

	async getState(): Promise<SecretSantaState> {
		return (await this.getStatus()).state;
	}

	async setState(state: SecretSantaState) {
		const current = await this.getState();
		if (state !== 'NotDrawn' && current === 'NotDrawn' && !this.#hasEverDrawn) {
			throw refusal(409, DRAW_FIRST);
		}
		this.#override = state;
		this.#stateChanged.raise();
	}

	async draw() {
		if ((await this.#deps.joinedCount()) < 3) {
			throw refusal(409, DRAW_NEEDS_THREE);
		}
		if ((await this.getState()) === 'Revealed') {
			throw refusal(409, ALREADY_REVEALED);
		}
		this.#hasEverDrawn = true;
		this.#override = 'Drawn';
		this.#pairs = secretSantaSeed;
		this.#drawNumber++;
		this.#stateChanged.raise();
	}

	async setDrawDate(drawAt: Instant): Promise<SantaStatus> {
		if (drawAt > this.#deps.partyStartsAt()) {
			throw refusal(400, DRAW_BEFORE_PARTY, 'drawAt');
		}
		this.#drawAt = drawAt;
		// A new date arms the automatic draw again; names already drawn stay drawn.
		if (this.#override === 'NotDrawn') {
			this.#override = null;
		}
		this.#stateChanged.raise();
		this.#deps.onDrawDateChanged?.();
		return this.getStatus();
	}

	async getReceiverSlug(giverSlug: string) {
		if ((await this.getState()) === 'NotDrawn') {
			return null;
		}
		return this.#pairs.find((pair) => pair.giverSlug === giverSlug)?.receiverSlug ?? null;
	}

	async getPairings() {
		return (await this.getState()) === 'Revealed' ? this.#pairs : [];
	}

	async getMatchesAsHost() {
		// Reading the state first lets the schedule run the draw if it's due.
		const state = await this.getState();
		return state !== 'NotDrawn' || this.#hasEverDrawn ? this.#pairs : [];
	}

	onStateChanged(listener: () => void) {
		return this.#stateChanged.listen(listener);
	}

	#stateNow(joined: number): SecretSantaState {
		if (this.#override !== null) {
			return this.#override;
		}
		const now = this.#deps.now();
		if (now < this.#drawAt || joined < 3) {
			return 'NotDrawn';
		}
		this.#hasEverDrawn = true;
		return now >= this.#deps.exchangeAt() ? 'Revealed' : 'Drawn';
	}
}
