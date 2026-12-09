import type { CodeReveal } from './codeReveal.ts';

/**
 * Holds the one code (or link) the Host may see right now. Only one at a time: a new action replaces it, and once
 * it's put away it's gone for good; nothing is saved in the browser and the API can't show a code again.
 */
export class OneTimeReveal {
	current: CodeReveal | null = $state(null);

	show(reveal: CodeReveal): void {
		this.current = reveal;
	}

	/** "Done, I've sent it": the code is forgotten. */
	dismiss(): void {
		this.current = null;
	}

	/** When someone is taken back, their reveal goes with them. */
	forget(slug: string): void {
		if (this.current?.slug === slug) {
			this.current = null;
		}
	}
}
