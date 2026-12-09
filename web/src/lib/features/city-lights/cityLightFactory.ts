import type { CityLight, LightDistance, LightFlicker, LightTone } from './cityLight.ts';
import { between, type RandomSource } from './seededRandom.ts';

/** How often a light is one of the few that twinkle. */
const FLICKER_CHANCE = 0.05;

/** Where a light goes and what it looks like; the factory adds its switch-on rank and any flicker. */
export interface LightShape {
	readonly x: number;
	readonly y: number;
	readonly radius: number;
	readonly tone: LightTone;
	readonly isDetail: boolean;
	readonly distance?: LightDistance;
	/** Street lamps come on first at dusk: their ranks are squeezed into the first part of the switch-on. */
	readonly rankCeiling?: number;
}

/** Finishes a light: rounds its numbers (so the prerendered HTML stays small) and draws its rank and flicker. */
export function makeLight(random: RandomSource, shape: LightShape): CityLight {
	const flicker: LightFlicker | null =
		random() < FLICKER_CHANCE
			? { duration: round(between(random, 2, 6), 2), delay: round(between(random, 0, 6), 2) }
			: null;
	return {
		x: round(clamp(shape.x, 0.004, 0.996), 4),
		y: round(clamp(shape.y, 0, 1), 4),
		radius: round(shape.radius, 2),
		tone: shape.tone,
		rank: round(random() * (shape.rankCeiling ?? 1), 3),
		isDetail: shape.isDetail,
		distance: shape.distance ?? 'near',
		flicker
	};
}

/** Mostly LED white and sodium, with the odd dim blue screen. */
export function pickTone(random: RandomSource): LightTone {
	const roll = random();
	if (roll < 0.52) {
		return 'led';
	}
	return roll < 0.9 ? 'sodium' : 'blue';
}

export function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

export function round(value: number, places: number): number {
	const factor = 10 ** places;
	return Math.round(value * factor) / factor;
}
