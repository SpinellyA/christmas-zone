import type { LocalPoint } from './cebuGeo.ts';
import type { Box } from './planeGeometry.ts';

/**
 * A bucket grid over the local plane, so "what's near this point?" looks at a few buckets instead of every road or
 * footprint in the city. Items are filed under every bucket their box touches.
 */
export class SpatialGrid<T> {
	readonly #cellSize: number;
	readonly #buckets = new Map<string, T[]>();

	constructor(cellSize: number) {
		this.#cellSize = cellSize;
	}

	insert(item: T, box: Box): void {
		const size = this.#cellSize;
		for (let cx = Math.floor(box.minX / size); cx <= Math.floor(box.maxX / size); cx++) {
			for (let cy = Math.floor(box.minY / size); cy <= Math.floor(box.maxY / size); cy++) {
				const key = `${cx},${cy}`;
				const bucket = this.#buckets.get(key);
				if (bucket) {
					bucket.push(item);
				} else {
					this.#buckets.set(key, [item]);
				}
			}
		}
	}

	/** Every item filed within `radius` of the point's bucket (each once). */
	near(point: LocalPoint, radius = 0): T[] {
		const size = this.#cellSize;
		const found = new Set<T>();
		for (let cx = Math.floor((point.x - radius) / size); cx <= Math.floor((point.x + radius) / size); cx++) {
			for (let cy = Math.floor((point.y - radius) / size); cy <= Math.floor((point.y + radius) / size); cy++) {
				this.#buckets.get(`${cx},${cy}`)?.forEach((item) => found.add(item));
			}
		}
		return [...found];
	}
}
