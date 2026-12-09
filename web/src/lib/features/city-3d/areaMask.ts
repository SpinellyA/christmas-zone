import type { LocalPoint } from './cebuGeo.ts';
import { boxOf, isInBox, isInPolygon, type Box, type Rings } from './planeGeometry.ts';
import { SpatialGrid } from './spatialGrid.ts';

/**
 * "Is this point inside any of these areas?" for the water and the built-up land. The fill asks it tens of thousands
 * of times, so the browser answers from a rasterised mask (rasterMask.ts); this one tests the polygons themselves,
 * for tests and small inputs.
 */
export interface AreaMask {
	/** Where any area is: nothing outside it is inside. */
	readonly box: Box | null;
	contains(point: LocalPoint): boolean;
}

export class PolygonMask implements AreaMask {
	readonly box: Box | null;
	readonly #grid = new SpatialGrid<Rings>(400);

	constructor(areas: readonly Rings[]) {
		const outers = areas.filter((rings) => rings[0]?.length);
		outers.forEach((rings) => this.#grid.insert(rings, boxOf(rings[0])));
		this.box = outers.length ? boxOf(outers.flatMap((rings) => rings[0])) : null;
	}

	contains(point: LocalPoint): boolean {
		if (!this.box || !isInBox(point, this.box)) {
			return false;
		}
		return this.#grid.near(point).some((rings) => isInPolygon(point, rings));
	}
}
