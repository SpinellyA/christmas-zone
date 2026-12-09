import type { AreaMask } from './areaMask.ts';
import type { LocalPoint } from './cebuGeo.ts';
import { MAX_DENSITY, zoneAt } from './cityZones.ts';
import { boxOf, distanceToSegment, isInBox, type Box, type Rings } from './planeGeometry.ts';
import { SpatialGrid } from './spatialGrid.ts';

/**
 * The fill buildings: OpenStreetMap only has a few building footprints in Cebu, so from Busay the real map reads as
 * roads on black. These are the buildings it's missing, placed where buildings really are: lots along the real
 * roads, and lots inside the real residential and commercial areas, but never on the water, on a road, on a real
 * OSM building, or on the lots kept for the House and the crew's towers.
 *
 * Every lot is a square of a fixed grid over the whole plane, and everything about its building (whether there is
 * one, its size, height and build order) comes from hashing the lot's grid position. So the same lot always gets the
 * same building, whatever order the map's tiles arrive in, and two tiles that both see a road agree on its lots.
 */

/** A real road, as a line on the local plane, and half its width in metres. */
export interface RoadLine {
	readonly points: readonly LocalPoint[];
	readonly halfWidth: number;
}

/** Ground kept clear: the TCZ House, the crew's towers. */
export interface ReservedPlot {
	readonly centre: LocalPoint;
	readonly radius: number;
}

export interface FillInput {
	readonly roads: readonly RoadLine[];
	/** Residential, commercial, industrial and retail land use. */
	readonly urbanAreas: AreaMask;
	readonly water: AreaMask;
	/** The real buildings OSM does have. */
	readonly footprints: readonly Rings[];
	readonly reserved: readonly ReservedPlot[];
	/** Nothing is placed outside this box. */
	readonly bounds: Box;
}

export interface FillBuilding {
	/** The middle of its footprint, in metres on the local plane. */
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly depth: number;
	readonly height: number;
	/** Which way it faces, in radians: along its road where it has one. */
	readonly angle: number;
	/** Its place in the build order, 0 to 1: lower ranks are finished first (see cityBuild.ts). */
	readonly rank: number;
	/** A steady random number for its windows. */
	readonly seed: number;
	/** Offices have long runs of lit windows by floor; homes are scattered. */
	readonly isOffice: boolean;
}

/** One lot of the grid, in metres. */
export const FILL_LOT = 24;
/** Buildings stand back this far from the edge of the road. */
const ROAD_SETBACK = 3;
/** Lots off the road are built on less often than roadside ones. */
const INLAND_SHARE = 0.72;
/** A lot inside an area looks this far for a road to face. */
const FACING_REACH = 70;
/** The most buildings the GPU is given. */
export const MAX_FILL = 26000;

interface Lot {
	readonly cx: number;
	readonly cy: number;
	readonly isRoadside: boolean;
	/** Distance to the road that sets its angle (Infinity when none). */
	readonly roadDistance: number;
	readonly angle: number;
}

interface RoadSegment {
	readonly a: LocalPoint;
	readonly b: LocalPoint;
	readonly halfWidth: number;
	readonly angle: number;
}

export function placeFillBuildings(input: FillInput, maxCount = MAX_FILL): FillBuilding[] {
	const segments = roadSegments(input.roads);
	const roadGrid = new SpatialGrid<RoadSegment>(100);
	segments.forEach((segment) => roadGrid.insert(segment, grow(boxOf([segment.a, segment.b]), segment.halfWidth)));
	const footprintGrid = new SpatialGrid<Box>(60);
	input.footprints.forEach((rings) => {
		if (rings[0]?.length) {
			const box = boxOf(rings[0]);
			footprintGrid.insert(box, box);
		}
	});

	const lots = new Map<number, Lot>();
	collectRoadsideLots(segments, input.bounds, lots);
	collectAreaLots(input.urbanAreas, input.bounds, roadGrid, lots);

	const buildings: FillBuilding[] = [];
	for (const lot of sortedLots(lots)) {
		const building = buildingOn(lot);
		if (building && isClear(building, input, roadGrid, footprintGrid)) {
			buildings.push(building);
		}
	}
	if (buildings.length <= maxCount) {
		return buildings;
	}
	// Too many for the GPU: keep a steady random share of them, the same share every time.
	return [...buildings]
		.sort((first, second) => first.seed - second.seed)
		.slice(0, maxCount)
		.sort((first, second) => first.y - second.y || first.x - second.x);
}

/** A steady random number from 0 to 1 for a lot and a salt (an integer hash, the same on every device). */
export function lotHash(cx: number, cy: number, salt: number): number {
	let hash = Math.imul(cx | 0, 374761393) ^ Math.imul(cy | 0, 668265263) ^ Math.imul(salt | 0, 2246822519);
	hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
	hash ^= hash >>> 16;
	return (hash >>> 0) / 4294967296;
}

function roadSegments(roads: readonly RoadLine[]): RoadSegment[] {
	const segments: RoadSegment[] = [];
	for (const road of roads) {
		for (let index = 1; index < road.points.length; index++) {
			const a = road.points[index - 1];
			const b = road.points[index];
			if (a.x === b.x && a.y === b.y) {
				continue;
			}
			segments.push({ a, b, halfWidth: road.halfWidth, angle: facing(Math.atan2(b.y - a.y, b.x - a.x)) });
		}
	}
	return segments;
}

/** A box is the same turned half a circle, so angles are kept in [0, π). */
function facing(angle: number): number {
	const turned = angle % Math.PI;
	return Math.round((turned < 0 ? turned + Math.PI : turned) * 1e4) / 1e4;
}

function collectRoadsideLots(segments: readonly RoadSegment[], bounds: Box, lots: Map<number, Lot>): void {
	for (const segment of segments) {
		const dx = segment.b.x - segment.a.x;
		const dy = segment.b.y - segment.a.y;
		const length = Math.hypot(dx, dy);
		const normal = { x: -dy / length, y: dx / length };
		const reach = segment.halfWidth + ROAD_SETBACK + FILL_LOT / 2;
		const steps = Math.max(1, Math.ceil(length / (FILL_LOT * 0.8)));
		for (let step = 0; step <= steps; step++) {
			const t = step / steps;
			for (const side of [-1, 1]) {
				const probe = {
					x: segment.a.x + dx * t + normal.x * side * reach,
					y: segment.a.y + dy * t + normal.y * side * reach
				};
				if (!isInBox(probe, bounds)) {
					continue;
				}
				const cx = Math.floor(probe.x / FILL_LOT);
				const cy = Math.floor(probe.y / FILL_LOT);
				if (!lots.has(lotKey(cx, cy)) && !isBuiltOn(cx, cy, true)) {
					continue;
				}
				const distance = distanceToSegment(lotCentre(cx, cy), segment.a, segment.b);
				offerLot(lots, { cx, cy, isRoadside: true, roadDistance: distance, angle: segment.angle });
			}
		}
	}
}

function collectAreaLots(
	areas: AreaMask,
	bounds: Box,
	roadGrid: SpatialGrid<RoadSegment>,
	lots: Map<number, Lot>
): void {
	const box = areas.box;
	if (!box) {
		return;
	}
	const from = { x: Math.max(box.minX, bounds.minX), y: Math.max(box.minY, bounds.minY) };
	const to = { x: Math.min(box.maxX, bounds.maxX), y: Math.min(box.maxY, bounds.maxY) };
	for (let cx = Math.floor(from.x / FILL_LOT); cx <= Math.floor(to.x / FILL_LOT); cx++) {
		for (let cy = Math.floor(from.y / FILL_LOT); cy <= Math.floor(to.y / FILL_LOT); cy++) {
			const centre = lotCentre(cx, cy);
			if (!areas.contains(centre) || lots.has(lotKey(cx, cy)) || !isBuiltOn(cx, cy, false)) {
				continue;
			}
			const road = nearestRoad(centre, roadGrid);
			offerLot(lots, {
				cx,
				cy,
				isRoadside: false,
				roadDistance: road?.distance ?? Infinity,
				angle: road?.angle ?? 0
			});
		}
	}
}

/** One number per lot, for the lot map. */
function lotKey(cx: number, cy: number): number {
	return (cx + 32768) * 65536 + (cy + 32768);
}

/**
 * Whether a lot gets a building at all: its hash against its zone's density (roadside lots more often). Asked as
 * soon as a lot is found, so the many empty lots are dropped before any other work.
 */
function isBuiltOn(cx: number, cy: number, isRoadside: boolean): boolean {
	const hash = lotHash(cx, cy, 1);
	// No zone is denser than MAX_DENSITY, so most empty lots are settled without working out their zone.
	return hash < MAX_DENSITY && hash < zoneAt(lotCentre(cx, cy)).density * (isRoadside ? 1 : INLAND_SHARE);
}

/**
 * The nearest road decides a lot's angle; a tie goes to the smaller angle, so tile order never matters. A lot that
 * won't be built on is never kept: dropping it can't change the outcome, as an inland offer is only less likely.
 */
function offerLot(lots: Map<number, Lot>, lot: Lot): void {
	const key = lotKey(lot.cx, lot.cy);
	const existing = lots.get(key);
	if (!existing && !isBuiltOn(lot.cx, lot.cy, lot.isRoadside)) {
		return;
	}
	if (
		!existing ||
		(lot.isRoadside && !existing.isRoadside) ||
		(lot.isRoadside === existing.isRoadside &&
			(lot.roadDistance < existing.roadDistance ||
				(lot.roadDistance === existing.roadDistance && lot.angle < existing.angle)))
	) {
		lots.set(key, lot);
	}
}

function nearestRoad(point: LocalPoint, roadGrid: SpatialGrid<RoadSegment>): { distance: number; angle: number } | null {
	let best: { distance: number; angle: number } | null = null;
	for (const segment of roadGrid.near(point, FACING_REACH)) {
		const distance = distanceToSegment(point, segment.a, segment.b);
		if (distance <= FACING_REACH && (!best || distance < best.distance)) {
			best = { distance, angle: segment.angle };
		}
	}
	return best;
}

function sortedLots(lots: Map<number, Lot>): Lot[] {
	return [...lots.values()].sort((first, second) => first.cy - second.cy || first.cx - second.cx);
}

function lotCentre(cx: number, cy: number): LocalPoint {
	return { x: (cx + 0.5) * FILL_LOT, y: (cy + 0.5) * FILL_LOT };
}

/** Whether the lot is built on, and what stands there: all from its hash and the zone it's in. */
function buildingOn(lot: Lot): FillBuilding | null {
	const random = (salt: number) => lotHash(lot.cx, lot.cy, salt);
	const centre = lotCentre(lot.cx, lot.cy);
	const zone = zoneAt(centre);
	if (random(1) >= zone.density * (lot.isRoadside ? 1 : INLAND_SHARE)) {
		return null;
	}
	const isTower = random(2) < 0.04 + 0.4 * zone.urbanity && zone.tallest > 16;
	const height = isTower
		? 14 + (zone.tallest - 14) * (0.25 + 0.75 * Math.pow(random(3), 1.6))
		: 3.5 + random(3) * (4 + 6 * zone.urbanity);
	const width = isTower ? 15 + random(4) * 12 : 7 + random(4) * 11;
	const depth = isTower ? 15 + random(5) * 12 : 7 + random(5) * 11;
	const jitter = FILL_LOT * 0.14;
	return {
		x: centre.x + (random(6) - 0.5) * jitter,
		y: centre.y + (random(7) - 0.5) * jitter,
		width,
		depth,
		height: Math.round(height * 10) / 10,
		angle: lot.angle,
		rank: random(8),
		seed: random(9),
		isOffice: isTower && height > 24
	};
}

function isClear(
	building: FillBuilding,
	input: FillInput,
	roadGrid: SpatialGrid<RoadSegment>,
	footprintGrid: SpatialGrid<Box>
): boolean {
	const point = { x: building.x, y: building.y };
	const half = Math.max(building.width, building.depth) / 2;
	if (!isInBox(point, input.bounds)) {
		return false;
	}
	if (input.reserved.some((plot) => Math.hypot(point.x - plot.centre.x, point.y - plot.centre.y) < plot.radius + half)) {
		return false;
	}
	if (roadGrid.near(point, half + 12).some((road) => distanceToSegment(point, road.a, road.b) < road.halfWidth + half * 0.8)) {
		return false;
	}
	if (footprintGrid.near(point, half).some((box) => isInBox(point, box, half))) {
		return false;
	}
	return !input.water.contains(point);
}

function grow(box: Box, by: number): Box {
	return { minX: box.minX - by, minY: box.minY - by, maxX: box.maxX + by, maxY: box.maxY + by };
}
