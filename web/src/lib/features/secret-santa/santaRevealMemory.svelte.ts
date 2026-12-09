/**
 * Remembers that you switched your match's light on, so it stays revealed while you move around
 * the app, until you hide it again or refresh the page.
 */
export class SantaRevealMemory {
	isRevealed = $state(false);
}
