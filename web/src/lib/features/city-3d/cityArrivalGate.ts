/**
 * Holds the 3D city's build until the landing page's arrival hands over to it, so the title and the city read as
 * one sequence. The city stage asks `isHeld` when it starts, and listens for the release.
 * Releasing is final and safe to repeat; a listener added after the release runs straight away.
 */
export class CityArrivalGate {
	#isHeld: boolean;
	readonly #listeners = new Set<() => void>();

	constructor(isHeld: boolean) {
		this.#isHeld = isHeld;
	}

	get isHeld(): boolean {
		return this.#isHeld;
	}

	release(): void {
		if (!this.#isHeld) {
			return;
		}
		this.#isHeld = false;
		const listeners = [...this.#listeners];
		this.#listeners.clear();
		listeners.forEach((listener) => listener());
	}

	/** Runs `listener` once, when the gate opens. Returns a function that stops listening. */
	onRelease(listener: () => void): () => void {
		if (!this.#isHeld) {
			listener();
			return () => {};
		}
		this.#listeners.add(listener);
		return () => this.#listeners.delete(listener);
	}
}
