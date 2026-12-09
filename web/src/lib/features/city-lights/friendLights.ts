import { between, seededRandom } from './seededRandom.ts';

/** A friend's light in the city: where it sits in the field (fractions, like every city light). */
export interface FriendLight {
	readonly slug: string;
	readonly label: string;
	readonly x: number;
	readonly y: number;
}

export interface FriendLightInput {
	readonly slug: string;
	readonly label: string;
}

/** How close two friends' lights may sit, so every name label has room. */
const MIN_GAP_X = 0.07;
const MIN_GAP_Y = 0.12;
const ATTEMPTS = 60;

/**
 * Places each friend somewhere in the city, spread out so no two lights crowd each other.
 * Deterministic: the same people and seed always give the same map.
 */
export function placeFriendLights(people: readonly FriendLightInput[], seed: string): FriendLight[] {
	const random = seededRandom(seed);
	const placed: FriendLight[] = [];
	for (const person of people) {
		let candidate = { x: 0, y: 0 };
		for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
			candidate = { x: between(random, 0.06, 0.94), y: between(random, 0.34, 0.86) };
			if (placed.every((other) => isFarEnough(other, candidate))) {
				break;
			}
		}
		placed.push({
			slug: person.slug,
			label: person.label,
			x: Math.round(candidate.x * 10000) / 10000,
			y: Math.round(candidate.y * 10000) / 10000
		});
	}
	return placed;
}

function isFarEnough(other: { x: number; y: number }, candidate: { x: number; y: number }): boolean {
	return Math.abs(other.x - candidate.x) > MIN_GAP_X || Math.abs(other.y - candidate.y) > MIN_GAP_Y;
}
