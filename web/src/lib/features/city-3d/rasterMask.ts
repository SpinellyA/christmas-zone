import type { AreaMask } from './areaMask.ts';
import type { Box, Rings } from './planeGeometry.ts';

/**
 * An area mask drawn into a canvas once (the browser fills polygons natively, fast), then read back as a grid of
 * yes/no cells, so each question is one array lookup. `cellSize` is metres per cell.
 */
export class RasterMask implements AreaMask {
	readonly box: Box | null;
	readonly #bounds: Box;
	readonly #cellSize: number;
	readonly #columns: number;
	readonly #rows: number;
	readonly #cells: Uint8Array;

	constructor(areas: readonly Rings[], bounds: Box, cellSize: number) {
		this.#bounds = bounds;
		this.#cellSize = cellSize;
		this.#columns = Math.ceil((bounds.maxX - bounds.minX) / cellSize);
		this.#rows = Math.ceil((bounds.maxY - bounds.minY) / cellSize);
		this.#cells = new Uint8Array(this.#columns * this.#rows);
		const outers = areas.filter((rings) => rings[0]?.length);
		this.box = outers.length ? bounds : null;
		const canvas = document.createElement('canvas');
		canvas.width = this.#columns;
		canvas.height = this.#rows;
		const context = canvas.getContext('2d', { willReadFrequently: true });
		if (!context || !outers.length) {
			return;
		}
		context.fillStyle = '#fff';
		// One path per polygon, so its holes stay open but two tiles' copies of the same water add up, not cancel.
		for (const rings of outers) {
			context.beginPath();
			for (const ring of rings) {
				ring.forEach((point, index) => {
					const x = (point.x - bounds.minX) / cellSize;
					const y = (bounds.maxY - point.y) / cellSize;
					if (index === 0) {
						context.moveTo(x, y);
					} else {
						context.lineTo(x, y);
					}
				});
				context.closePath();
			}
			context.fill('evenodd');
		}
		const pixels = context.getImageData(0, 0, this.#columns, this.#rows).data;
		for (let cell = 0; cell < this.#cells.length; cell++) {
			this.#cells[cell] = pixels[cell * 4] > 127 ? 1 : 0;
		}
	}

	contains(point: { readonly x: number; readonly y: number }): boolean {
		const column = Math.floor((point.x - this.#bounds.minX) / this.#cellSize);
		const row = Math.floor((this.#bounds.maxY - point.y) / this.#cellSize);
		if (column < 0 || row < 0 || column >= this.#columns || row >= this.#rows) {
			return false;
		}
		return this.#cells[row * this.#columns + column] === 1;
	}
}
