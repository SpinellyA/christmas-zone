import { mercatorX, mercatorY, type GeoBounds, type LngLat } from './cebuGeo.ts';

/**
 * The ground's height anywhere in Metro Cebu, read straight from the terrarium elevation tiles (the same files the
 * map draws its terrain from, so the browser already has them cached). MapLibre can answer the same question, but
 * at about a quarter of a millisecond each, and the fill asks it thousands of times; this answers from memory.
 */

/** Terrarium packs metres into a pixel's colour: red × 256 + green + blue / 256 − 32768. */
export function terrariumHeight(red: number, green: number, blue: number): number {
	return red * 256 + green + blue / 256 - 32768;
}

const TILE_SIZE = 256;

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
		const scale = 2 ** zoom;
		const xs = [Math.floor(mercatorX(bounds.west) * scale), Math.floor(mercatorX(bounds.east) * scale)];
		const ys = [Math.floor(mercatorY(bounds.north) * scale), Math.floor(mercatorY(bounds.south) * scale)];
		const loads: Promise<void>[] = [];
		for (let x = xs[0]; x <= xs[1]; x++) {
			for (let y = ys[0]; y <= ys[1]; y++) {
				const url = urlTemplate.replace('{z}', String(zoom)).replace('{x}', String(x)).replace('{y}', String(y));
				loads.push(
					decodeTile(url).then(
						(heights) => void grid.#tiles.set(`${x},${y}`, heights),
						() => undefined
					)
				);
			}
		}
		await Promise.all(loads);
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
		return Math.max(0, top * (1 - fy) + bottom * fy) * this.#exaggeration;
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

async function decodeTile(url: string): Promise<Float32Array> {
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`Terrain tile ${response.status}`);
	}
	const bitmap = await createImageBitmap(await response.blob());
	const canvas = new OffscreenCanvas(TILE_SIZE, TILE_SIZE);
	const context = canvas.getContext('2d', { willReadFrequently: true });
	if (!context) {
		throw new Error('No canvas');
	}
	context.drawImage(bitmap, 0, 0);
	const pixels = context.getImageData(0, 0, TILE_SIZE, TILE_SIZE).data;
	const heights = new Float32Array(TILE_SIZE * TILE_SIZE);
	for (let index = 0; index < heights.length; index++) {
		heights[index] = terrariumHeight(pixels[index * 4], pixels[index * 4 + 1], pixels[index * 4 + 2]);
	}
	return heights;
}
