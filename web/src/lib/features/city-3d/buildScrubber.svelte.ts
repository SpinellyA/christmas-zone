import { SPRING_BACK_IDLE_MS, SPRING_BACK_SECONDS, springBackValue } from './buildScrub.ts';

/**
 * The scrubber's moving parts: where the thumb is while someone holds it, and the spring back to now when they let
 * go (or stop pressing keys for a few seconds). With reduced motion it jumps back instead of springing.
 */
export class BuildScrubber {
	/** The track value being shown instead of now, or null while the scrubber follows now. */
	value: number | null = $state(null);
	readonly #nowValue: () => number;
	#idleTimer: ReturnType<typeof setTimeout> | null = null;
	#frame = 0;

	/** `nowValue` is where now sits on the track, read when the spring back starts. */
	constructor(nowValue: () => number) {
		this.#nowValue = nowValue;
	}

	/** The thumb moved (a drag or a key): show that moment, and spring back if it's then left alone. */
	scrubTo(value: number): void {
		this.#cancelSpring();
		this.value = value;
		this.#clearIdle();
		this.#idleTimer = setTimeout(() => this.letGo(), SPRING_BACK_IDLE_MS);
	}

	/** Let go: head back to now. */
	letGo(): void {
		this.#clearIdle();
		const from = this.value;
		if (from === null) {
			return;
		}
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			this.value = null;
			return;
		}
		const to = this.#nowValue();
		const startedAt = performance.now();
		const step = (timestamp: number) => {
			const elapsed = (timestamp - startedAt) / 1000;
			if (elapsed >= SPRING_BACK_SECONDS) {
				this.#frame = 0;
				this.value = null;
				return;
			}
			this.value = springBackValue(from, to, elapsed);
			this.#frame = requestAnimationFrame(step);
		};
		this.#cancelSpring();
		this.#frame = requestAnimationFrame(step);
	}

	dispose(): void {
		this.#clearIdle();
		this.#cancelSpring();
	}

	#clearIdle(): void {
		if (this.#idleTimer !== null) {
			clearTimeout(this.#idleTimer);
			this.#idleTimer = null;
		}
	}

	#cancelSpring(): void {
		cancelAnimationFrame(this.#frame);
		this.#frame = 0;
	}
}
