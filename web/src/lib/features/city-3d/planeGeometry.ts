import type { LocalPoint } from './cebuGeo.ts';

/** A polygon on the local plane: the outer ring first, then any holes. Rings may or may not repeat their start. */
export type Rings = readonly (readonly LocalPoint[])[];

export interface Box {
	readonly minX: number;
	readonly minY: number;
	readonly maxX: number;
	readonly maxY: number;
}

/** How far a point is from the segment a–b. */
export function distanceToSegment(point: LocalPoint, a: LocalPoint, b: LocalPoint): number {
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	const lengthSquared = dx * dx + dy * dy;
	const along = lengthSquared === 0 ? 0 : ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared;
	const t = Math.max(0, Math.min(1, along));
	return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy));
}

/** Even-odd test against one ring. */
function isInRing(point: LocalPoint, ring: readonly LocalPoint[]): boolean {
	let inside = false;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const a = ring[i];
		const b = ring[j];
		if (a.y > point.y !== b.y > point.y && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) {
			inside = !inside;
		}
	}
	return inside;
}

/** Inside the outer ring and outside every hole. */
export function isInPolygon(point: LocalPoint, rings: Rings): boolean {
	if (rings.length === 0 || !isInRing(point, rings[0])) {
		return false;
	}
	return !rings.slice(1).some((hole) => isInRing(point, hole));
}

export function boxOf(points: readonly LocalPoint[]): Box {
	let minX = Infinity;
	let minY = Infinity;
	let maxX = -Infinity;
	let maxY = -Infinity;
	for (const point of points) {
		minX = Math.min(minX, point.x);
		minY = Math.min(minY, point.y);
		maxX = Math.max(maxX, point.x);
		maxY = Math.max(maxY, point.y);
	}
	return { minX, minY, maxX, maxY };
}

export function isInBox(point: LocalPoint, box: Box, margin = 0): boolean {
	return (
		point.x >= box.minX - margin &&
		point.x <= box.maxX + margin &&
		point.y >= box.minY - margin &&
		point.y <= box.maxY + margin
	);
}
