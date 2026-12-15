import { mercatorX, mercatorY, type GeoBounds, type LngLat } from './cebuGeo.ts';
import { ELEVATION_TILE_SIZE as TILE_SIZE, loadHeights } from './elevationTile.ts';
import { tilesOver, tileUrl } from './tileRange.ts';

/**
 * The ground's height anywhere in Metro Cebu, read straight from the terrarium elevation tiles (the same files the
 * map draws its terrain from, so the browser already has them cached). MapLibre can answer the same question, but
 * at about a quarter of a millisecond each, and the fill asks it thousands of times; this answers from memory.
 */
export class TerrainGrid {
	readonly #zoom: number;
	readonly #exaggeration: number;
	readonly #tiles = new Map<string, Float32Array>();

	private constructor(zoom: number, exaggeration: number) {
		this.#zoom = zoom;
		this.#exaggeration = exaggeration;
	}

	/** Loads every tile over `bounds` at `zoom`; tiles that fail read as sea level. */
	static async load(urlTemplate: string, bounds: GeoBounds, zoom: number, exaggeration: number): Promise<TerrainGrid> {
		const grid = new TerrainGrid(zoom, exaggeration);
		await Promise.allSettled(
			tilesOver(bounds, zoom).map(async (tile) => {
				grid.#tiles.set(`${tile.x},${tile.y}`, await loadHeights(tileUrl(urlTemplate, tile)));
			})
		);
		return grid;
	}

	/** The ground's height in metres (times the map's terrain exaggeration), interpolated between pixels. */
	heightAt(point: LngLat): number {
		const scale = 2 ** this.#zoom;
		const px = mercatorX(point.lng) * scale * TILE_SIZE - 0.5;
		const py = mercatorY(point.lat) * scale * TILE_SIZE - 0.5;
		const x0 = Math.floor(px);
		const y0 = Math.floor(py);
		const fx = px - x0;
		const fy = py - y0;
		const top = this.#pixel(x0, y0) * (1 - fx) + this.#pixel(x0 + 1, y0) * fx;
		const bottom = this.#pixel(x0, y0 + 1) * (1 - fx) + this.#pixel(x0 + 1, y0 + 1) * fx;
		return (top * (1 - fy) + bottom * fy) * this.#exaggeration;
	}

	#pixel(x: number, y: number): number {
		const tile = this.#tiles.get(`${Math.floor(x / TILE_SIZE)},${Math.floor(y / TILE_SIZE)}`);
		if (!tile) {
			return 0;
		}
		const column = ((x % TILE_SIZE) + TILE_SIZE) % TILE_SIZE;
		const row = ((y % TILE_SIZE) + TILE_SIZE) % TILE_SIZE;
		return tile[row * TILE_SIZE + column];
	}
}
