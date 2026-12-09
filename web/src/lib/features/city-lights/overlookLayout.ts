import type { CityLight, LightDistance } from './cityLight.ts';
import { makeLight, pickTone } from './cityLightFactory.ts';
import { isBehindRidge } from './busayRidge.ts';
import { between, seededRandom, type RandomSource } from './seededRandom.ts';

/** A patch of the field kept clear of lights (behind a label), in field fractions. */
export interface FieldClearing {
	readonly left: number;
	readonly right: number;
	readonly top: number;
	readonly bottom: number;
}

export interface OverlookLayoutOptions {
	/** Same seed, same city. */
	readonly seed: string;
	/** How many lights make up the body of the city. Streets, the shore and the bridge add about 60% more. */
	readonly count: number;
	/** Patches kept dark so labels read cleanly. */
	readonly clearings?: readonly FieldClearing[];
}

/** The far shore (Mactan) just under the horizon hairline, then the dark channel, then the city's waterfront. */
const FAR_SHORE = { top: 0.012, bottom: 0.042 };
const CHANNEL = { top: 0.05, bottom: 0.128 };
const WATERFRONT_Y = 0.138;
/** Where the streets meet: on the waterfront, a little right of centre. */
const VANISHING_POINT = { x: 0.58, y: WATERFRONT_Y };
/** Where each avenue leaves the bottom edge of the field (some off-screen, so they come in at an angle). */
const AVENUE_ENDS = [-0.4, 0.18, 0.82, 1.5];
/** Cross streets, by how far away they are (world units: 1 is at the bottom edge). */
const CROSS_STREETS = [2.3, 4.6];
const DISTRICT_COUNT = 6;
const DISTRICT_SHARE = 0.5;
/** Streets, the waterfront and the bridge switch on first, so even a sparse city shows its shape. */
const STREET_RANK_CEILING = 0.3;

/**
 * The view from the Busay hill: Cebu City laid out on the plain below in perspective. Lights get smaller, dimmer
 * and denser toward the horizon; sodium street strings converge on the waterfront; the channel is a dark band with
 * a ship or two and one bridge across; the Busay hill hides the near-left corner. Deterministic for a given seed.
 */
export function layoutOverlook(options: OverlookLayoutOptions): CityLight[] {
	const random = seededRandom(options.seed);
	const clearings = options.clearings ?? [];
	const isVisible = (x: number, y: number) =>
		!isBehindRidge(x, y) && !clearings.some((patch) => isInside(patch, x, y));

	const lights: CityLight[] = [
		...farShore(random, Math.round(options.count * 0.08)),
		...channelLights(random),
		...waterfront(random, Math.round(options.count * 0.08)),
		...avenues(random),
		...crossStreets(random)
	].filter((light) => isVisible(light.x, light.y));

	const districts = Array.from({ length: DISTRICT_COUNT }, () => ({
		x: between(random, 0.08, 0.95),
		depth: between(random, 0.05, 0.7)
	}));
	let placed = 0;
	for (let attempt = 0; placed < options.count && attempt < options.count * 4; attempt++) {
		const light =
			random() < DISTRICT_SHARE
				? districtLight(random, districts[attempt % DISTRICT_COUNT])
				: cityLight(random);
		if (isVisible(light.x, light.y)) {
			lights.push(light);
			placed++;
		}
	}
	return lights;
}

/** How near a point of the plain is, from 0 (the waterfront) to 1 (the bottom edge). */
function nearnessAt(y: number): number {
	return Math.max(0, (y - WATERFRONT_Y) / (1 - WATERFRONT_Y));
}

/** The screen height of a point on the plain at a world distance (1 = the bottom edge). */
function yAtDistance(distance: number): number {
	return WATERFRONT_Y + (1 - WATERFRONT_Y) / distance;
}

function distanceBand(nearness: number): LightDistance {
	if (nearness < 0.16) {
		return 'far';
	}
	return nearness < 0.42 ? 'mid' : 'near';
}

/** A light on the plain: its size and brightness follow how near it is. */
function plainLight(random: RandomSource, x: number, y: number): CityLight {
	const nearness = nearnessAt(y);
	return makeLight(random, {
		x,
		y,
		radius: 0.45 + 1.55 * nearness + random() * 0.3 * nearness,
		tone: pickTone(random),
		isDetail: nearness < 0.3 && random() < 0.5,
		distance: distanceBand(nearness)
	});
}

/** Scattered lights, weighted toward the horizon (more city fits in each line of the view as it recedes). */
function cityLight(random: RandomSource): CityLight {
	const y = WATERFRONT_Y + 0.012 + (1 - WATERFRONT_Y - 0.012) * Math.pow(random(), 1.9);
	return plainLight(random, random(), y);
}

/** A busy neighbourhood: wide and shallow far away, rounder up close. */
function districtLight(random: RandomSource, district: { x: number; depth: number }): CityLight {
	const y = WATERFRONT_Y + 0.012 + (1 - WATERFRONT_Y - 0.012) * Math.pow(district.depth, 1.6);
	const nearness = nearnessAt(y);
	const spreadX = (random() + random() + random() - 1.5) * (0.05 + 0.12 * nearness);
	const spreadY = (random() + random() + random() - 1.5) * (0.012 + 0.09 * nearness);
	return plainLight(random, district.x + spreadX, Math.max(WATERFRONT_Y + 0.008, y + spreadY));
}

/** Mactan across the water: a thin, dim strip of tiny lights right under the horizon. */
function farShore(random: RandomSource, count: number): CityLight[] {
	return Array.from({ length: count }, () =>
		makeLight(random, {
			x: random(),
			y: between(random, FAR_SHORE.top, FAR_SHORE.bottom),
			radius: 0.45,
			tone: random() < 0.6 ? 'led' : 'sodium',
			isDetail: random() < 0.5,
			distance: 'far'
		})
	);
}

/** The channel stays dark: one bridge across it and a couple of ships' lights. */
function channelLights(random: RandomSource): CityLight[] {
	const lights: CityLight[] = [];
	const start = between(random, 0.68, 0.74);
	const lamps = 9;
	for (let lamp = 0; lamp <= lamps; lamp++) {
		const along = Math.pow(lamp / lamps, 1.3);
		lights.push(
			makeLight(random, {
				x: start + 0.07 * along,
				y: FAR_SHORE.bottom + (WATERFRONT_Y - FAR_SHORE.bottom) * along,
				radius: 0.5 + 0.25 * along,
				tone: 'sodium',
				isDetail: false,
				distance: 'far',
				rankCeiling: STREET_RANK_CEILING
			})
		);
	}
	for (const x of [between(random, 0.1, 0.3), between(random, 0.4, 0.6)]) {
		lights.push(
			makeLight(random, {
				x,
				y: between(random, CHANNEL.top + 0.015, CHANNEL.bottom - 0.02),
				radius: 0.6,
				tone: 'led',
				isDetail: false,
				distance: 'mid'
			})
		);
	}
	return lights;
}

/** The port along the waterfront: a tight, bright line where the city meets the water. */
function waterfront(random: RandomSource, count: number): CityLight[] {
	return Array.from({ length: count }, () =>
		makeLight(random, {
			x: random(),
			y: WATERFRONT_Y + between(random, -0.004, 0.006),
			radius: 0.55,
			tone: random() < 0.55 ? 'sodium' : 'led',
			isDetail: false,
			distance: 'far',
			rankCeiling: STREET_RANK_CEILING
		})
	);
}

/** Sodium avenues running from the foot of the hill to the waterfront, lamps evenly spaced on the ground. */
function avenues(random: RandomSource): CityLight[] {
	const lights: CityLight[] = [];
	for (const endX of AVENUE_ENDS) {
		for (let distance = 1.08; distance < 13; distance += 0.62) {
			const y = yAtDistance(distance);
			const along = (y - VANISHING_POINT.y) / (1 - VANISHING_POINT.y);
			const x = VANISHING_POINT.x + (endX - VANISHING_POINT.x) * along;
			if (x <= 0 || x >= 1) {
				continue;
			}
			lights.push(streetLamp(random, x, y));
		}
	}
	return lights;
}

/** Cross streets: straight strings of lamps along the plain, tighter the further away they are. */
function crossStreets(random: RandomSource): CityLight[] {
	const lights: CityLight[] = [];
	for (const distance of CROSS_STREETS) {
		const y = yAtDistance(distance);
		const spacing = 0.066 / distance;
		for (let x = spacing / 2 + random() * spacing; x < 1; x += spacing) {
			lights.push(streetLamp(random, x, y));
		}
	}
	return lights;
}

function streetLamp(random: RandomSource, x: number, y: number): CityLight {
	const nearness = nearnessAt(y);
	return makeLight(random, {
		x,
		y,
		radius: 0.5 + 1.4 * nearness,
		tone: 'sodium',
		isDetail: false,
		distance: distanceBand(nearness),
		rankCeiling: STREET_RANK_CEILING
	});
}

function isInside(patch: FieldClearing, x: number, y: number): boolean {
	return x >= patch.left && x <= patch.right && y >= patch.top && y <= patch.bottom;
}
