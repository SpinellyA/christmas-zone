/**
 * A tiny repeatable random number generator. The same seed always gives the same numbers,
 * so the city lights land in the same spots on the server (prerender) and in the browser.
 */
export type RandomSource = () => number;

/** Turns any text ("busay", a friend's slug) into a 32-bit number to seed the generator with. */
export function hashText(text: string): number {
	let hash = 2166136261;
	for (let index = 0; index < text.length; index++) {
		hash ^= text.charCodeAt(index);
		hash = Math.imul(hash, 16777619);
	}
	return hash >>> 0;
}

/** Mulberry32: small, fast and good enough for placing dots. Returns numbers in [0, 1). */
export function seededRandom(seed: string): RandomSource {
	let state = hashText(seed);
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let mixed = state;
		mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
		mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
	};
}

/** A random number between `min` and `max`. */
export function between(random: RandomSource, min: number, max: number): number {
	return min + random() * (max - min);
}
