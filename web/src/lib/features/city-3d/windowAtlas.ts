import { seededRandom, type RandomSource } from '#lib/features/city-lights/seededRandom.ts';

/**
 * The lit-window textures for the city's walls, drawn once into canvases: a grid of window cells, each a pane in
 * one of the overlook's lights (LED white mostly, sodium, the odd dim blue, a rare cyan or indigo screen), some with
 * blinds, half-drawn curtains or a lamp low in the room. Offices light whole floors in long runs; homes are
 * scattered single panes. The shader decides which panes are switched on; the texture is what each looks like lit.
 * Black means "no pane here", so a pane that's switched off can still show faintly as glass (the Light-Off rule).
 */

/** Cells across and down one atlas; one cell is one window bay of one storey. */
export const ATLAS_COLUMNS = 64;
export const ATLAS_ROWS = 64;
const CELL = 8;

const LED = ['#dfe7ff', '#eef3ff', '#cfdcff', '#f4f6ff'];
const SODIUM = ['#ffb347', '#ffc874', '#ffd9a0', '#ffcf8a'];
const DIM_BLUE = '#6f86bd';
const ACCENTS = ['#5ce1ff', '#5b4fff'];

function pick<T>(random: RandomSource, list: readonly T[]): T {
	return list[Math.floor(random() * list.length)];
}

/** One pane's colour: mostly LED white, a quarter sodium, a little dim blue, under 4% cool accent. */
function paneColor(random: RandomSource, isOffice: boolean): string {
	const roll = random();
	if (roll < 0.035) {
		return pick(random, ACCENTS);
	}
	if (roll < 0.11) {
		return DIM_BLUE;
	}
	return roll < (isOffice ? 0.33 : 0.52) ? pick(random, SODIUM) : pick(random, LED);
}

export function drawWindowAtlas(kind: 'office' | 'home'): HTMLCanvasElement {
	const isOffice = kind === 'office';
	const random = seededRandom(`tcz-windows-${kind}`);
	const canvas = document.createElement('canvas');
	canvas.width = ATLAS_COLUMNS * CELL;
	canvas.height = ATLAS_ROWS * CELL;
	const context = canvas.getContext('2d');
	if (!context) {
		return canvas;
	}
	context.fillStyle = '#000';
	context.fillRect(0, 0, canvas.width, canvas.height);
	for (let row = 0; row < ATLAS_ROWS; row++) {
		let column = 0;
		while (column < ATLAS_COLUMNS) {
			const run = isOffice ? 3 + Math.floor(random() * 10) : 1;
			const color = paneColor(random, isOffice);
			const brightness = 0.55 + random() * 0.45;
			for (let step = 0; step < run && column < ATLAS_COLUMNS; step++, column++) {
				const x = column * CELL;
				const y = row * CELL;
				const [paneX, paneY, paneWidth, paneHeight] = isOffice
					? [x + 1.5, y + 2, CELL - 3, CELL - 4]
					: [x + 2, y + 1.6, 4, 4.6];
				context.globalAlpha = brightness;
				context.fillStyle = color;
				context.fillRect(paneX, paneY, paneWidth, paneHeight);
				drawPaneDetail(context, random, paneX, paneY, paneWidth, paneHeight);
				context.globalAlpha = 1;
			}
		}
	}
	return canvas;
}

/** Blinds, a half-drawn curtain, or a lamp low in the room: never all panes alike. */
function drawPaneDetail(
	context: CanvasRenderingContext2D,
	random: RandomSource,
	x: number,
	y: number,
	width: number,
	height: number
): void {
	const variant = random();
	context.globalAlpha = 0.75;
	context.fillStyle = '#000';
	if (variant < 0.16) {
		for (let slat = y + 0.8; slat < y + height; slat += 1.4) {
			context.fillRect(x, slat, width, 0.5);
		}
	} else if (variant < 0.32) {
		const curtain = width * (0.3 + random() * 0.45);
		context.fillRect(random() < 0.5 ? x : x + width - curtain, y, curtain, height);
	} else if (variant < 0.44) {
		context.fillRect(x, y, width, height * 0.45);
	}
}

/**
 * The pattern for OSM's own buildings (MapLibre's fill-extrusion-pattern can't switch windows one by one): a tile
 * of panes with `lit` of them on and the rest faint glass. It's redrawn when the lit share moves on.
 */
export function windowPatternImage(lit: number, size = 32): { width: number; height: number; data: Uint8Array } {
	const random = seededRandom('tcz-osm-windows');
	const data = new Uint8Array(size * size * 4);
	const facade = [7, 8, 11];
	const glass = [19, 20, 24];
	for (let index = 0; index < size * size; index++) {
		data.set([...facade, 255], index * 4);
	}
	for (let row = 0; row < size; row += 4) {
		for (let column = 0; column < size; column += 4) {
			// Every pane draws the same random numbers whatever `lit` is, so raising it only ever adds panes.
			const isOn = random() < lit * 0.78;
			const paneLight = hexBytes(paneColor(random, false));
			const paneBrightness = 0.6 + random() * 0.4;
			const color = isOn ? paneLight : glass;
			const brightness = isOn ? paneBrightness : 1;
			for (let dy = 1; dy < 3; dy++) {
				for (let dx = 1; dx < 3; dx++) {
					const at = ((row + dy) * size + column + dx) * 4;
					data.set([color[0] * brightness, color[1] * brightness, color[2] * brightness, 255], at);
				}
			}
		}
	}
	return { width: size, height: size, data };
}

function hexBytes(hex: string): number[] {
	const value = Number.parseInt(hex.slice(1), 16);
	return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}
