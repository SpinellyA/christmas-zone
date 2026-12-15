import { describe, expect, it } from 'vitest';
import { MIN_LIT } from '#lib/features/city-lights/cityLitFraction.ts';
import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
import { DAY, HOUR } from '#lib/shared/time/duration.ts';
import { PolygonMask } from './areaMask.ts';
import { BLOOM_SETTINGS, bloomQualityFor, type BloomDevice } from './bloomQuality.ts';
import { packBoxes, type BoxSpec } from './boxGeometry.ts';
import { fromLocal, localBounds, METRO_CEBU, TCZ_HOUSE, toLocal, type LocalPoint } from './cebuGeo.ts';
import { ALL_CITY_CREDITS, MAP_CREDITS, PHOTO_CREDIT } from './cityAttribution.ts';
import { cityBuildAt, isWindowOn, MIN_BUILT, storeysStanding } from './cityBuild.ts';
import { chooseCityMode, mayLoadMap, type CityModeConditions } from './cityMode.ts';
import { crewSpecs, houseSpecs } from './citySpecs.ts';
import { cityTween, houseGlowFor } from './cityTween.ts';
import { CREW_LOT_COUNT, CREW_PHOTO_SPOTS, crewLots, HOUSE_PHOTO_SPOT } from './crewQuarter.ts';
import { crewTowersFor, crewTowerStyle, placeCrewTowers, SCAFFOLD_SHARE } from './crewTowers.ts';
import { FILL_LOT, placeFillBuildings, type FillInput } from './fillBuildings.ts';
import { nightStyle } from './mapStyle.ts';
import { DEFAULT_PERSON_COLOR, personColor } from './personColor.ts';
import { isOnCrop, onCrop, PHOTO_CROPS } from './photoFrame.ts';
import type { Rings } from './planeGeometry.ts';
import { isTap, pickScreenTower } from './screenPicking.ts';
import { placeTag } from './tagPlacement.ts';
import { terrariumHeight } from './elevationTile.ts';
import { roadsFrom } from './tileFeatures.ts';
import { towerLabelFor } from './towerLabel.ts';

const party = {
	startsAt: Date.UTC(2026, 11, 26, 11, 0),
	endsAt: Date.UTC(2026, 11, 26, 19, 0)
} as PartyDetails;

function square(centre: LocalPoint, half: number): Rings {
	return [
		[
			{ x: centre.x - half, y: centre.y - half },
			{ x: centre.x + half, y: centre.y - half },
			{ x: centre.x + half, y: centre.y + half },
			{ x: centre.x - half, y: centre.y + half }
		]
	];
}

/** A small made-up district: a grid of streets, a bay of water, one real OSM building and a reserved plot. */
function district(): FillInput {
	const centre = toLocal({ lng: 123.9055, lat: 10.3185 });
	const roads = [];
	for (let line = -4; line <= 4; line++) {
		roads.push({
			points: [
				{ x: centre.x - 1000, y: centre.y + line * 120 },
				{ x: centre.x + 1000, y: centre.y + line * 120 }
			],
			halfWidth: 6
		});
		roads.push({
			points: [
				{ x: centre.x + line * 140, y: centre.y - 600 },
				{ x: centre.x + line * 140, y: centre.y + 600 }
			],
			halfWidth: 4.5
		});
	}
	return {
		roads,
		urbanAreas: new PolygonMask([square(centre, 500)]),
		water: new PolygonMask([square({ x: centre.x + 700, y: centre.y }, 260)]),
		footprints: [square({ x: centre.x - 60, y: centre.y + 60 }, 30)],
		reserved: [{ centre: { x: centre.x + 200, y: centre.y - 200 }, radius: 60 }],
		bounds: { minX: centre.x - 900, minY: centre.y - 550, maxX: centre.x + 950, maxY: centre.y + 550 }
	};
}

describe('fill buildings', () => {
	const input = district();
	const fill = placeFillBuildings(input);

	it('fills the district with buildings', () => {
		expect(fill.length).toBeGreaterThan(300);
	});

	it('is the same city every time', () => {
		expect(placeFillBuildings(district())).toEqual(fill);
	});

	it("doesn't care what order the map's tiles gave the roads in", () => {
		const shuffled = { ...input, roads: [...input.roads].reverse() };

		expect(placeFillBuildings(shuffled)).toEqual(fill);
	});

	it('stays inside its bounds', () => {
		const { minX, minY, maxX, maxY } = input.bounds;

		expect(fill.every((building) => building.x >= minX && building.x <= maxX && building.y >= minY && building.y <= maxY)).toBe(true);
	});

	it('never builds on the water, on a real OSM building or on a reserved plot', () => {
		const footprint = input.footprints[0][0];
		const isOnFootprint = (point: LocalPoint) =>
			point.x > footprint[0].x && point.x < footprint[1].x && point.y > footprint[0].y && point.y < footprint[2].y;
		const plot = input.reserved[0];

		expect(fill.some((building) => input.water.contains(building))).toBe(false);
		expect(fill.some(isOnFootprint)).toBe(false);
		expect(fill.some((building) => Math.hypot(building.x - plot.centre.x, building.y - plot.centre.y) < plot.radius)).toBe(false);
	});

	it('keeps off the roads themselves', () => {
		const onRoad = fill.filter((building) =>
			input.roads.some((road) => {
				const [a, b] = road.points;
				const distance = a.x === b.x ? Math.abs(building.x - a.x) : Math.abs(building.y - a.y);
				return distance < road.halfWidth;
			})
		);

		expect(onRoad).toEqual([]);
	});

	it('builds taller in the Business Park than out in the suburbs', () => {
		const suburb = toLocal({ lng: 123.86, lat: 10.37 });
		const suburbInput: FillInput = {
			...input,
			roads: input.roads.map((road) => ({
				...road,
				points: road.points.map((point) => ({ x: point.x - input.bounds.minX + suburb.x - 900, y: point.y - input.bounds.minY + suburb.y - 550 }))
			})),
			urbanAreas: new PolygonMask([square(suburb, 500)]),
			water: new PolygonMask([]),
			footprints: [],
			reserved: [],
			bounds: { minX: suburb.x - 900, minY: suburb.y - 550, maxX: suburb.x + 950, maxY: suburb.y + 550 }
		};
		const tallest = (buildings: { height: number }[]) => Math.max(...buildings.map((building) => building.height));

		expect(tallest(fill)).toBeGreaterThan(60);
		expect(tallest(placeFillBuildings(suburbInput))).toBeLessThan(20);
	});

	it('gives up whole buildings, not parts, when there are too many', () => {
		const capped = placeFillBuildings(input, 100);

		expect(capped).toHaveLength(100);
		expect(capped.every((building) => fill.some((kept) => kept.x === building.x && kept.y === building.y))).toBe(true);
	});

	it('uses a lot size that fits a Cebu block', () => {
		expect(FILL_LOT).toBeGreaterThanOrEqual(16);
		expect(FILL_LOT).toBeLessThanOrEqual(40);
	});
});

describe('the local plane', () => {
	it('round-trips a longitude and latitude', () => {
		const back = fromLocal(toLocal(TCZ_HOUSE));

		expect(back.lng).toBeCloseTo(TCZ_HOUSE.lng, 9);
		expect(back.lat).toBeCloseTo(TCZ_HOUSE.lat, 9);
	});

	it('puts the TCZ House north-west of the middle, up the hill', () => {
		const house = toLocal(TCZ_HOUSE);

		expect(house.x).toBeLessThan(0);
		expect(house.y).toBeGreaterThan(4000);
	});

	it('reads terrarium heights', () => {
		expect(terrariumHeight(128, 0, 0)).toBe(0);
		expect(terrariumHeight(130, 88, 0)).toBe(600);
	});
});

describe('roads from the tiles', () => {
	it('keeps streets with their width and drops footpaths', () => {
		const roads = roadsFrom([
			{ geometry: { type: 'LineString', coordinates: [[123.9, 10.3], [123.91, 10.3]] }, properties: { class: 'primary' } },
			{ geometry: { type: 'LineString', coordinates: [[123.9, 10.3], [123.91, 10.31]] }, properties: { class: 'path' } }
		]);

		expect(roads).toHaveLength(1);
		expect(roads[0].halfWidth).toBe(9);
		expect(roads[0].points[1].x - roads[0].points[0].x).toBeCloseTo(1096, -1);
	});
});

describe("friends' towers", () => {
	const people = ['andi', 'bea', 'dana', 'drew', 'faye', 'mika', 'pia'].map((slug) => ({
		slug,
		status: 'Joined' as const
	}));

	it('places each friend by their slug, the same way every time', () => {
		expect(placeCrewTowers(people, CREW_LOT_COUNT)).toEqual(placeCrewTowers(people, CREW_LOT_COUNT));
	});

	it('never puts two friends on one lot', () => {
		const lots = placeCrewTowers(people, 8).map((spot) => spot.lot);

		expect(new Set(lots).size).toBe(lots.length);
	});

	it("doesn't move anyone when a new friend is invited", () => {
		const before = placeCrewTowers(people, 8);
		const after = placeCrewTowers([...people, { slug: 'kai', status: 'Invited' }], 8);

		expect(after.slice(0, people.length)).toEqual(before);
	});

	it('stops at the number of lots', () => {
		expect(placeCrewTowers(people, 3)).toHaveLength(3);
	});

	it('has a map lot and a photo spot for every lot, all on the phone crop too', () => {
		expect(crewLots()).toHaveLength(CREW_LOT_COUNT);
		expect(CREW_PHOTO_SPOTS).toHaveLength(CREW_LOT_COUNT);
		expect(CREW_PHOTO_SPOTS.every((spot) => isOnCrop(spot, PHOTO_CROPS.phone) && isOnCrop(spot, PHOTO_CROPS.wide))).toBe(true);
		expect(isOnCrop(HOUSE_PHOTO_SPOT, PHOTO_CROPS.phone)).toBe(true);
	});

	it('keeps the lots apart and inside Metro Cebu', () => {
		const lots = crewLots();
		const bounds = localBounds(METRO_CEBU);
		const closest = Math.min(
			...lots.flatMap((lot, index) => lots.slice(index + 1).map((other) => Math.hypot(lot.x - other.x, lot.y - other.y)))
		);

		expect(closest).toBeGreaterThan(100);
		expect(lots.every((lot) => lot.x > bounds.minX && lot.x < bounds.maxX && lot.y > bounds.minY && lot.y < bounds.maxY)).toBe(true);
	});

	it('raises and lights a friend who is in, and scaffolds an invited one', () => {
		expect(crewTowerStyle('Joined')).toEqual({ look: 'risen', storeyShare: 1, windowsOn: true });
		expect(crewTowerStyle('Invited')).toEqual({ look: 'scaffold', storeyShare: SCAFFOLD_SHARE, windowsOn: false });
	});

	it('glows in their own colour, or sodium until they pick one', () => {
		const towers = crewTowersFor(
			[
				{ slug: 'mika', status: 'Joined', color: '#5ce1ff' },
				{ slug: 'bea', status: 'Joined' },
				{ slug: 'dana', status: 'Invited', color: 'not a colour' }
			],
			'mika',
			CREW_LOT_COUNT
		);

		expect(towers.map((tower) => tower.color)).toEqual(['#5CE1FF', DEFAULT_PERSON_COLOR, DEFAULT_PERSON_COLOR]);
		expect(towers[0].isYours).toBe(true);
		expect(personColor({ color: null })).toBe(DEFAULT_PERSON_COLOR);
	});

	it('draws joined towers in their colour with a crown glow, and invited ones as a scaffold', () => {
		const towers = crewTowersFor(
			[
				{ slug: 'mika', status: 'Joined', color: '#ff0000' },
				{ slug: 'bea', status: 'Invited', color: '#00ff00' }
			],
			null,
			CREW_LOT_COUNT
		);
		const specs = crewSpecs(towers.map((tower) => ({ tower, at: { x: 0, y: 0 }, ground: 10 })));

		expect(specs.boxes).toHaveLength(1);
		expect(specs.boxes[0].tint).toEqual([1, 0, 0]);
		expect(specs.glows[0].color).toEqual([1, 0, 0]);
		expect(specs.scaffolds).toHaveLength(1);
		expect(specs.scaffolds[0].color).toEqual([0, 1, 0]);
	});

	it('puts the House on its ground, with neighbours that light while it blazes', () => {
		const house = houseSpecs({ x: 0, y: 0 }, () => 600);

		expect(house.box.base).toBeCloseTo(599);
		expect(house.glows.filter((glow) => glow.kind === 2).length).toBeGreaterThan(5);
		expect(houseGlowFor('blazing').neighbours).toBe(1);
		expect(houseGlowFor('waiting').neighbours).toBe(0);
	});
});

describe('the GPU buffers', () => {
	const box: BoxSpec = {
		x: 0,
		y: 0,
		base: 5,
		width: 10,
		depth: 8,
		height: 30,
		angle: 0.3,
		rank: 0.4,
		seed: 0.5,
		isOffice: true,
		tint: [1, 1, 1],
		isAlwaysLit: false,
		slot: -1,
		crown: 0
	};

	it('packs four walls and a roof per building, plus a crown band when asked', () => {
		expect(packBoxes([box]).position.length).toBe(20 * 3);
		expect(packBoxes([{ ...box, crown: 4 }]).position.length).toBe(36 * 3);
		expect(packBoxes([box, box]).index.length).toBe(2 * 5 * 6);
	});

	it('stands on its ground and reaches its height', () => {
		const heights = [...packBoxes([box]).position].filter((_, index) => index % 3 === 2);

		expect(Math.min(...heights)).toBe(5);
		expect(Math.max(...heights)).toBe(35);
	});
});

describe('which city shows', () => {
	const desktop: CityModeConditions = {
		prefersReducedMotion: false,
		hasWebGL2: true,
		deviceQuality: 'full',
		saveData: false,
		mapLoad: 'ready'
	};

	it('shows the map on a capable desktop once it is ready, and the photo until then', () => {
		expect(chooseCityMode(desktop)).toEqual({ mode: 'map', reason: 'map' });
		expect(chooseCityMode({ ...desktop, mapLoad: 'loading' }).mode).toBe('photo');
	});

	it('stays on the photo when tiles fail or are slow', () => {
		expect(chooseCityMode({ ...desktop, mapLoad: 'tiles-failed' })).toEqual({ mode: 'photo', reason: 'tiles-failed' });
		expect(chooseCityMode({ ...desktop, mapLoad: 'timed-out' })).toEqual({ mode: 'photo', reason: 'timed-out' });
	});

	it("never loads the map without WebGL 2, with reduced motion, on phones or weak GPUs, or when saving data", () => {
		expect(mayLoadMap({ ...desktop, hasWebGL2: false })).toBe('no-webgl2');
		expect(mayLoadMap({ ...desktop, prefersReducedMotion: true })).toBe('reduced-motion');
		expect(mayLoadMap({ ...desktop, deviceQuality: 'lite' })).toBe('low-power');
		expect(mayLoadMap({ ...desktop, deviceQuality: 'off' })).toBe('low-power');
		expect(mayLoadMap({ ...desktop, saveData: true })).toBe('save-data');
	});
});

describe('the device check', () => {
	const desktop: BloomDevice = { isWebGL2: true, isCoarsePointer: false, viewWidth: 1440, gpuName: 'ANGLE (NVIDIA GeForce RTX 3060)' };

	it('is full on a desktop GPU, lite on phones and off on software or weak devices', () => {
		expect(bloomQualityFor(desktop)).toBe('full');
		expect(bloomQualityFor({ ...desktop, isCoarsePointer: true })).toBe('lite');
		expect(bloomQualityFor({ ...desktop, viewWidth: 390 })).toBe('lite');
		expect(bloomQualityFor({ ...desktop, gpuName: 'Google SwiftShader' })).toBe('off');
		expect(bloomQualityFor({ ...desktop, deviceMemory: 1 })).toBe('off');
		expect(BLOOM_SETTINGS.full.resolution).toBeGreaterThan(BLOOM_SETTINGS.lite.resolution);
	});
});

describe('the build', () => {
	it('is a partial city a month out', () => {
		const build = cityBuildAt(party.startsAt - 30 * DAY, party);

		expect(build.built).toBeGreaterThanOrEqual(MIN_BUILT);
		expect(build.built).toBeLessThan(0.7);
		expect(build.lit).toBeGreaterThanOrEqual(MIN_LIT);
	});

	it('only ever grows as the night nears, and stands whole and lit on the night', () => {
		const builds = [45, 30, 20, 10, 5, 1, 0.1].map((days) => cityBuildAt(party.startsAt - days * DAY, party).built);

		expect(builds).toEqual([...builds].sort((a, b) => a - b));
		expect(cityBuildAt(party.startsAt + HOUR, party)).toEqual({ built: 1, lit: 1 });
		expect(cityBuildAt(party.endsAt + HOUR, party).lit).toBeLessThan(0.5);
	});

	it('stands whole once its rank is passed, rises within the band, and is a plot before', () => {
		expect(storeysStanding(20, 0.3, 0.5)).toBe(20);
		expect(storeysStanding(20, 0.55, 0.5)).toBe(10);
		expect(storeysStanding(20, 0.9, 0.5)).toBe(0);
		expect(isWindowOn(20, 20, 0.2, 0.5)).toBe(true);
		expect(isWindowOn(10, 20, 0.2, 0.5)).toBe(false);
	});

	it('arrives from bare plots and dark windows, then settles where the clock says', () => {
		const tween = cityTween({ built: 0.6, lit: 0.6, houseGlow: 1, neighbours: 0 }, { built: 0.8, lit: 0.7, houseGlow: 1, neighbours: 0 }, 'arrive', 10);

		expect(tween.valuesAt(10)).toEqual({ built: 0, lit: 0, houseGlow: 0, neighbours: 0 });
		expect(tween.valuesAt(30)).toEqual({ built: 0.8, lit: 0.7, houseGlow: 1, neighbours: 0 });
		expect(tween.isMovingAt(11)).toBe(true);
		expect(tween.isMovingAt(30)).toBe(false);
	});

	it('jumps straight there when still (reduced motion)', () => {
		const tween = cityTween({ built: 0, lit: 0, houseGlow: 0, neighbours: 0 }, { built: 1, lit: 1, houseGlow: 1.9, neighbours: 1 }, 'still', 0);

		expect(tween.valuesAt(0)).toEqual({ built: 1, lit: 1, houseGlow: 1.9, neighbours: 1 });
		expect(tween.isMovingAt(0)).toBe(false);
	});
});

describe('pointing and tapping', () => {
	const towers = [
		{ slug: 'far', base: { x: 100, y: 200 }, top: { x: 100, y: 120 }, halfWidth: 6, depth: 900 },
		{ slug: 'near', base: { x: 104, y: 220 }, top: { x: 104, y: 100 }, halfWidth: 10, depth: 300 }
	];

	it('picks the nearer tower where two overlap, and none when far off', () => {
		expect(pickScreenTower({ x: 102, y: 150 }, towers, 8)).toBe('near');
		expect(pickScreenTower({ x: 300, y: 150 }, towers, 8)).toBeNull();
	});

	it('counts a tap only if it stays put and ends where it started', () => {
		expect(isTap({ x: 0, y: 0 }, { x: 3, y: 2 }, 'mika', 'mika')).toBe(true);
		expect(isTap({ x: 0, y: 0 }, { x: 9, y: 0 }, 'mika', 'mika')).toBe(false);
		expect(isTap({ x: 0, y: 0 }, { x: 1, y: 0 }, 'mika', 'bea')).toBe(false);
	});
});

describe('labels', () => {
	const mika = { slug: 'mika', tag: 'MikaElf', fullName: 'Mock Mika', photoUrl: null, joinedAt: 1, color: '#5CE1FF', livesAtHouse: false, location: null };

	it('names a friend who is in and links to their card; an invited one is not in yet', () => {
		expect(towerLabelFor({ ...mika, status: 'Joined' }, null)).toMatchObject({ title: 'MikaElf', href: '/participants/mika' });
		expect(towerLabelFor({ ...mika, status: 'Invited', joinedAt: null }, null)).toMatchObject({
			detail: 'Invited, not in yet',
			href: null
		});
		expect(towerLabelFor({ ...mika, status: 'Joined' }, 'mika').detail).toBe('Mock Mika (you)');
	});

	it('hangs a tag on a full leader where there is room, shorter near the top, flipped near the right edge', () => {
		const options = { viewWidth: 1000, leader: 40, tagHeight: 50, tagWidth: 200 };

		expect(placeTag({ x: 100, y: 300 }, options)).toEqual({ x: 100, y: 300, leader: 40, side: 'right' });
		expect(placeTag({ x: 900, y: 70 }, options)).toEqual({ x: 900, y: 70, leader: 20, side: 'left' });
	});

	it('places photo spots on either crop', () => {
		expect(onCrop({ u: 0.5, v: 0.65 }, PHOTO_CROPS.wide)).toEqual({ u: 0.5, v: 0.5 });
		expect(onCrop({ u: 0.5, v: 0.64 }, PHOTO_CROPS.phone)).toEqual({ u: 0.5, v: 0.5 });
	});
});

describe('attribution', () => {
	const text = (credits: readonly (readonly { text: string }[])[]) => credits.flat().map((link) => link.text).join(' ');

	it('credits OpenStreetMap, OpenMapTiles, OpenFreeMap and the terrain under the map', () => {
		expect(text(MAP_CREDITS)).toContain('© OpenStreetMap contributors');
		expect(text(MAP_CREDITS)).toContain('OpenMapTiles');
		expect(text(MAP_CREDITS)).toContain('OpenFreeMap');
		expect(text(MAP_CREDITS)).toContain('Terrain');
	});

	it('credits the photo, its author and its licence', () => {
		expect(text([PHOTO_CREDIT])).toContain('Bjeweld');
		expect(text([PHOTO_CREDIT])).toContain('CC BY-SA 4.0');
		expect(PHOTO_CREDIT.some((link) => link.href?.includes('commons.wikimedia.org'))).toBe(true);
		expect(ALL_CITY_CREDITS).toHaveLength(MAP_CREDITS.length + 1);
	});

	it("keeps the sources' attribution in the map style", () => {
		const style = nightStyle({ vectorTiles: ['https://example.test/{z}/{x}/{y}.pbf'], demTiles: ['https://example.test/{z}/{x}/{y}.png'] });
		const omt = style.sources.omt as { attribution?: string; bounds?: number[]; maxzoom?: number };
		const dem = style.sources.dem as { attribution?: string };

		expect(omt.attribution).toContain('OpenStreetMap');
		expect(omt.attribution).toContain('OpenMapTiles');
		expect(dem.attribution).toContain('Terrain');
		expect(omt.maxzoom).toBeLessThanOrEqual(14);
		expect(omt.bounds).toEqual([METRO_CEBU.west, METRO_CEBU.south, METRO_CEBU.east, METRO_CEBU.north]);
		expect(style.layers.some((layer) => layer.type === 'symbol')).toBe(false);
	});
});
