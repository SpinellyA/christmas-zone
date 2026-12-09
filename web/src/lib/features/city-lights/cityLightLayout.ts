import type { CityLight } from './cityLight.ts';
import { makeLight, pickTone } from './cityLightFactory.ts';
import { between, seededRandom, type RandomSource } from './seededRandom.ts';

export interface CityLayoutOptions {
	/** Same seed, same city. */
	readonly seed: string;
	/** Roughly how many lights (roads and the bridge add a few more). */
	readonly count: number;
	/** The far shore and the bridge across the water at the top of the field. On by default. */
	readonly withShore?: boolean;
}

/** Where the water sits, between the far shore's lights and the city. */
const SHORE = { top: 0.03, bottom: 0.12 };
const BRIDGE_Y = 0.165;
const CITY_TOP = 0.22;
const ROAD_COUNT = 4;
const DISTRICT_COUNT = 7;
/** How many city lights belong to a busy district; the rest are scattered. */
const DISTRICT_SHARE = 0.55;

/**
 * Lays out the night view from Busay: a strip of lights on the far shore, a bridge strand over dark water,
 * then the city, densest in the middle distance and thinning out on the dark hillside below the viewer.
 * Street lamps run along a few roads that fan out toward the viewer. Deterministic for a given seed.
 */
export function layoutCityLights(options: CityLayoutOptions): CityLight[] {
	const random = seededRandom(options.seed);
	const withShore = options.withShore ?? true;
	const shoreCount = withShore ? Math.round(options.count * 0.18) : 0;
	const cityCount = options.count - shoreCount;

	const lights: CityLight[] = [];
	for (let index = 0; index < shoreCount; index++) {
		lights.push(shoreLight(random));
	}
	if (withShore) {
		lights.push(...bridgeLights(random));
	}
	const districts = Array.from({ length: DISTRICT_COUNT }, () => ({
		x: between(random, 0.05, 0.95),
		depth: between(random, 0.1, 0.75)
	}));
	for (let index = 0; index < cityCount; index++) {
		lights.push(
			random() < DISTRICT_SHARE
				? districtLight(random, districts[index % DISTRICT_COUNT])
				: cityLight(random)
		);
	}
	for (let road = 0; road < ROAD_COUNT; road++) {
		lights.push(...roadLights(random));
	}
	return lights;
}

function shoreLight(random: RandomSource): CityLight {
	return makeLight(random, {
		x: random(),
		y: between(random, SHORE.top, SHORE.bottom),
		radius: between(random, 0.55, 0.85),
		tone: random() < 0.6 ? 'led' : 'sodium',
		isDetail: random() < 0.6
	});
}

/** A gentle arc of evenly spaced lamps across the water. */
function bridgeLights(random: RandomSource): CityLight[] {
	const start = between(random, 0.26, 0.34);
	const end = start + between(random, 0.2, 0.26);
	const lamps = 16;
	const lights: CityLight[] = [];
	for (let lamp = 0; lamp <= lamps; lamp++) {
		const along = lamp / lamps;
		const sag = Math.sin(along * Math.PI) * 0.012;
		lights.push(
			makeLight(random, {
				x: start + (end - start) * along,
				y: BRIDGE_Y - sag,
				radius: 0.8,
				tone: 'sodium',
				isDetail: lamp % 2 === 1
			})
		);
	}
	return lights;
}

/** The city: weighted toward the middle distance, with bigger dots closer to the viewer. */
function cityLight(random: RandomSource): CityLight {
	const depth = Math.pow((random() + random()) / 2, 1.3);
	return cityLightAt(random, random(), depth);
}

/**
 * A light in one of the busy districts: clustered around the district's centre, wider than it is deep
 * (the city is seen at a low angle), so the view reads as neighbourhoods rather than a starfield.
 */
function districtLight(random: RandomSource, district: { x: number; depth: number }): CityLight {
	const spreadX = (random() + random() + random() - 1.5) * 0.16;
	const spreadDepth = (random() + random() + random() - 1.5) * 0.1;
	const depth = Math.min(0.98, Math.max(0, district.depth + spreadDepth));
	return cityLightAt(random, district.x + spreadX, depth);
}

function cityLightAt(random: RandomSource, x: number, depth: number): CityLight {
	const y = CITY_TOP + (1 - CITY_TOP - 0.02) * depth;
	return makeLight(random, {
		x,
		y,
		radius: 0.75 + 1.3 * depth + random() * 0.4,
		tone: pickTone(random),
		isDetail: y < 0.6 && random() < 0.45
	});
}

/** One road of sodium lamps, from the middle distance toward the viewer, spaced wider as it comes closer. */
function roadLights(random: RandomSource): CityLight[] {
	const startX = between(random, 0.2, 0.8);
	const endX = startX + between(random, -0.45, 0.45);
	const lamps = Math.round(between(random, 14, 22));
	const lights: CityLight[] = [];
	for (let lamp = 1; lamp <= lamps; lamp++) {
		const along = Math.pow(lamp / lamps, 1.6);
		const y = CITY_TOP + 0.04 + (1 - CITY_TOP - 0.06) * along;
		lights.push(
			makeLight(random, {
				x: startX + (endX - startX) * along,
				y,
				radius: 0.8 + 1.1 * along,
				tone: 'sodium',
				isDetail: false
			})
		);
	}
	return lights;
}
