/** A point in the view, in CSS pixels from its top-left corner. */
export interface ScreenPoint {
	readonly x: number;
	readonly y: number;
}

/** A friend's tower as it lands on screen: the middle of its foot and its top, and half its width there. */
export interface ScreenTower {
	readonly slug: string;
	readonly base: ScreenPoint;
	readonly top: ScreenPoint;
	readonly halfWidth: number;
	/** How far it is from the camera (any unit): where two overlap, the nearer one is in front. */
	readonly depth: number;
}

/** Fingers are wide: a tap this many CSS pixels off a tower still counts. */
export const TAP_SLOP = 8;
/** A tap moves less than this, in CSS pixels; more is a drag or a scroll. */
export const TAP_TRAVEL = 6;

/** Which tower is under a point of the view, if any; a near miss within `slop` pixels still counts. */
export function pickScreenTower(point: ScreenPoint, towers: readonly ScreenTower[], slop: number): string | null {
	let best: ScreenTower | null = null;
	for (const tower of towers) {
		const left = Math.min(tower.base.x, tower.top.x) - tower.halfWidth - slop;
		const right = Math.max(tower.base.x, tower.top.x) + tower.halfWidth + slop;
		const top = Math.min(tower.base.y, tower.top.y) - slop;
		const bottom = Math.max(tower.base.y, tower.top.y) + slop;
		const isInside = point.x >= left && point.x <= right && point.y >= top && point.y <= bottom;
		if (isInside && (best === null || tower.depth < best.depth)) {
			best = tower;
		}
	}
	return best?.slug ?? null;
}

/**
 * Whether a press counts as a tap: it moved less than `TAP_TRAVEL` pixels and ended on the same thing it started on,
 * so a drifting press or a scroll never opens a player card.
 */
export function isTap(start: ScreenPoint, end: ScreenPoint, startTarget: string | null, endTarget: string | null): boolean {
	return Math.abs(end.x - start.x) < TAP_TRAVEL && Math.abs(end.y - start.y) < TAP_TRAVEL && startTarget === endTarget;
}
