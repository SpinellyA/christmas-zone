import { seededRandom } from '#lib/features/city-lights/seededRandom.ts';
import type { BoxSpec } from './boxGeometry.ts';
import { STOREY } from './boxGeometry.ts';
import type { LocalPoint } from './cebuGeo.ts';
import { cityPalette, rgbFromHex, type Rgb } from './cityPalette.ts';
import { CREW_STOREY_METRES, CREW_TOWER_WIDTH } from './crewQuarter.ts';
import type { CrewTower } from './crewTowers.ts';
import type { FillBuilding } from './fillBuildings.ts';

/**
 * What the GPU draws, worked out from the city's plan: the fill buildings, each friend's tower (risen in their
 * colour, or a scaffold), the TCZ House, and the lights that glow. Plain numbers; no three.js here.
 */

/** One glowing light. */
export interface GlowSpec {
	readonly x: number;
	readonly y: number;
	readonly z: number;
	/** The ground under it, so it rides up with its building. */
	readonly base: number;
	readonly rank: number;
	readonly slot: number;
	/** 0: a friend's crown; 1: the House; 2: one of the House's neighbours. */
	readonly kind: 0 | 1 | 2;
	readonly color: Rgb;
	/** Its glow's size, in metres. */
	readonly size: number;
}

/** The fill is drawn this much taller than life, like OSM's buildings (mapStyle.ts), so the city stands up. */
export const HEIGHT_SCALE = 1.4;
const WHITE: Rgb = [1, 1, 1];

export function fillSpecs(fill: readonly FillBuilding[], groundAt: (point: LocalPoint) => number): BoxSpec[] {
	return fill.map((building) => ({
		x: building.x,
		y: building.y,
		base: groundAt(building) - 0.5,
		width: building.width,
		depth: building.depth,
		height: building.height * HEIGHT_SCALE,
		angle: building.angle,
		rank: building.rank,
		seed: building.seed,
		isOffice: building.isOffice,
		tint: WHITE,
		isAlwaysLit: false,
		slot: -1,
		crown: 0
	}));
}

/** A friend's tower, the lot it stands on, and the ground there. */
export interface PlacedCrewTower {
	readonly tower: CrewTower;
	readonly at: LocalPoint;
	readonly ground: number;
}

export interface CrewSpecs {
	readonly boxes: BoxSpec[];
	readonly glows: GlowSpec[];
	/** Each invited friend's scaffold: line segments (pairs of points) and their colour. */
	readonly scaffolds: { readonly slot: number; readonly color: Rgb; readonly lines: Float32Array }[];
}

/** How tall a friend's tower is when finished, in metres. */
export function crewTowerHeight(tower: CrewTower): number {
	return tower.floors * CREW_STOREY_METRES;
}

/** Friends' towers go up first, so the arrival raises the crew's quarter early on. */
function crewRank(slot: number): number {
	return 0.02 + (slot % 10) * 0.012;
}

export function crewSpecs(placed: readonly PlacedCrewTower[]): CrewSpecs {
	const boxes: BoxSpec[] = [];
	const glows: GlowSpec[] = [];
	const scaffolds: CrewSpecs['scaffolds'][number][] = [];
	for (const { tower, at, ground } of placed) {
		const color = rgbFromHex(tower.color);
		const height = crewTowerHeight(tower);
		if (tower.style.look === 'scaffold') {
			scaffolds.push({ slot: tower.slot, color, lines: scaffoldLines(at, ground, height * tower.style.storeyShare) });
			continue;
		}
		boxes.push({
			x: at.x,
			y: at.y,
			base: ground - 0.5,
			width: CREW_TOWER_WIDTH,
			depth: CREW_TOWER_WIDTH,
			height,
			angle: -0.28,
			rank: crewRank(tower.slot),
			seed: ((tower.slot + 1) / 23) % 1,
			isOffice: true,
			tint: color,
			isAlwaysLit: tower.style.windowsOn,
			slot: tower.slot,
			crown: 5
		});
		glows.push({
			x: at.x,
			y: at.y,
			z: ground + height + 6,
			base: ground,
			rank: crewRank(tower.slot),
			slot: tower.slot,
			kind: 0,
			color,
			size: 120
		});
	}
	return { boxes, glows, scaffolds };
}

/** An unfinished tower: its edges and a ring every few storeys, as hairlines. */
export function scaffoldLines(at: LocalPoint, ground: number, height: number): Float32Array {
	const half = CREW_TOWER_WIDTH / 2;
	const cos = Math.cos(-0.28);
	const sin = Math.sin(-0.28);
	const corners = [
		[-half, -half],
		[half, -half],
		[half, half],
		[-half, half]
	].map(([along, across]) => [at.x + along * cos - across * sin, at.y + along * sin + across * cos]);
	const points: number[] = [];
	for (const [x, y] of corners) {
		points.push(x, y, ground, x, y, ground + height);
	}
	const ringEvery = STOREY * 3;
	for (let level = 0; level <= height + 0.01; level += ringEvery) {
		for (let side = 0; side < 4; side++) {
			const [ax, ay] = corners[side];
			const [bx, by] = corners[(side + 1) % 4];
			points.push(ax, ay, ground + level, bx, by, ground + level);
		}
	}
	return new Float32Array(points);
}

/** The House's slot, so it never matches a friend's. */
export const HOUSE_SLOT = -2;

/**
 * The people who live at the TCZ House have no tower: their colours gather as a small ring of lights around the
 * House's roof, a few metres out, so the House reads as theirs too.
 */
export function houseResidentGlows(at: LocalPoint, ground: number, colors: readonly string[]): GlowSpec[] {
	return colors.map((color, index) => {
		const angle = -Math.PI / 2 + (index / Math.max(1, colors.length)) * Math.PI * 2;
		return {
			x: at.x + Math.cos(angle) * 16,
			y: at.y + Math.sin(angle) * 16,
			z: ground + 14,
			base: ground,
			rank: 0,
			slot: HOUSE_SLOT,
			kind: 0,
			color: rgbFromHex(color),
			size: 34
		};
	});
}

export function houseSpecs(
	at: LocalPoint,
	groundAt: (point: LocalPoint) => number,
	residentColors: readonly string[] = []
): { box: BoxSpec; glows: GlowSpec[] } {
	const ground = groundAt(at);
	const sodium = rgbFromHex(cityPalette.sodium);
	const height = 9;
	const box: BoxSpec = {
		x: at.x,
		y: at.y,
		base: ground - 1,
		width: 22,
		depth: 15,
		height,
		angle: 0.4,
		rank: 0,
		seed: 0.37,
		isOffice: false,
		tint: sodium,
		isAlwaysLit: true,
		slot: HOUSE_SLOT,
		crown: 0
	};
	const glows: GlowSpec[] = [
		{ x: at.x, y: at.y, z: ground + height + 10, base: ground, rank: 0, slot: HOUSE_SLOT, kind: 1, color: sodium, size: 90 },
		...houseResidentGlows(at, ground, residentColors)
	];
	// The neighbours on the hill: a few homes around the House that switch on with it at 7 PM.
	const random = seededRandom('tcz-house-neighbours');
	const led = rgbFromHex(cityPalette.led);
	for (let index = 0; index < 14; index++) {
		const angle = random() * Math.PI * 2;
		const distance = 70 + random() * 240;
		const spot = { x: at.x + Math.cos(angle) * distance, y: at.y + Math.sin(angle) * distance };
		const spotGround = groundAt(spot);
		glows.push({
			x: spot.x,
			y: spot.y,
			z: spotGround + 6,
			base: spotGround,
			rank: 0,
			slot: HOUSE_SLOT,
			kind: 2,
			color: random() < 0.6 ? sodium : led,
			size: 16 + random() * 10
		});
	}
	return { box, glows };
}
