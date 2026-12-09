/**
 * The arrival's promise never to leave text unlit: whatever happens (GSAP never loads, the tab is hidden and the
 * timeline stalls, a script throws), everything is shown in its final state by a deadline.
 */

/** How long the page's CSS keeps the title unlit before showing it anyway (the `arrival-hold` keyframes). */
export const CSS_HOLD_MS = 3000;
/** GSAP has to be ready this long before the CSS hold would let go, or the arrival is skipped. */
const START_MARGIN_MS = 400;
/** How long after the timeline's planned end the safety reveal waits before stepping in. */
const PLAY_GRACE_MS = 1200;

/** Whether the timeline can still start after the page's CSS has held the title unlit for `heldMs`. */
export function canStartAfterHold(heldMs: number): boolean {
	return heldMs < CSS_HOLD_MS - START_MARGIN_MS;
}

/** The safety deadline for a timeline planned to end at `endsAt` seconds, in milliseconds from its start. */
export function playDeadlineMs(endsAt: number): number {
	return Math.round(endsAt * 1000) + PLAY_GRACE_MS;
}

export interface SafetyTimers {
	setTimeout(handler: () => void, ms: number): unknown;
	clearTimeout(handle: unknown): void;
}

/**
 * Calls `reveal` after `ms`, unless cancelled first. `reschedule` moves the deadline (from now). `reveal` runs at
 * most once, whether by the timer or by `revealNow`.
 */
export class SafetyReveal {
	readonly #reveal: () => void;
	readonly #timers: SafetyTimers;
	#handle: unknown = null;
	#isDone = false;

	constructor(reveal: () => void, ms: number, timers: SafetyTimers = globalThis as SafetyTimers) {
		this.#reveal = reveal;
		this.#timers = timers;
		this.reschedule(ms);
	}

	get isDone(): boolean {
		return this.#isDone;
	}

	reschedule(ms: number): void {
		if (this.#isDone) {
			return;
		}
		this.#clear();
		this.#handle = this.#timers.setTimeout(() => this.revealNow(), ms);
	}

	revealNow(): void {
		if (this.#isDone) {
			return;
		}
		this.#isDone = true;
		this.#clear();
		this.#reveal();
	}

	/** The arrival finished on its own: nothing to rescue. */
	cancel(): void {
		this.#isDone = true;
		this.#clear();
	}

	#clear(): void {
		if (this.#handle !== null) {
			this.#timers.clearTimeout(this.#handle);
			this.#handle = null;
		}
	}
}
