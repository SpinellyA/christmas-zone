import { orbitBearing } from './flyInCamera.ts';

/**
 * The slow circle around a friend's glow: turns the map's bearing a little every frame while it runs, and asks for
 * no frames at all once it stops (there is no idle loop).
 */
export class CameraOrbit {
	readonly #getBearing: () => number;
	readonly #setBearing: (bearing: number) => void;
	#frame = 0;
	#startedAt = 0;
	#startBearing = 0;

	constructor(getBearing: () => number, setBearing: (bearing: number) => void) {
		this.#getBearing = getBearing;
		this.#setBearing = setBearing;
	}

	get isRunning(): boolean {
		return this.#frame !== 0;
	}

	start(): void {
		if (this.isRunning) {
			return;
		}
		this.#startBearing = this.#getBearing();
		this.#startedAt = performance.now();
		this.#frame = requestAnimationFrame(this.#step);
	}

	stop(): void {
		cancelAnimationFrame(this.#frame);
		this.#frame = 0;
	}

	#step = (now: number): void => {
		this.#setBearing(orbitBearing(this.#startBearing, (now - this.#startedAt) / 1000));
		this.#frame = requestAnimationFrame(this.#step);
	};
}
