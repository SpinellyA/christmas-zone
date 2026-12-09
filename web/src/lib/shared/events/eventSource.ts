/**
 * A tiny "event" like C#'s `event Action<T>`: services raise it, components listen.
 * `listen` returns a function that stops listening, which fits Svelte's `$effect` cleanup.
 */
export class EventSource<T = void> {
	#listeners = new Set<(value: T) => void>();

	listen(listener: (value: T) => void): () => void {
		this.#listeners.add(listener);
		return () => this.#listeners.delete(listener);
	}

	raise(value: T): void {
		for (const listener of this.#listeners) {
			listener(value);
		}
	}
}
