import { repairedHeights } from './elevationRepair.ts';

/** Terrarium packs metres into a pixel's colour: red × 256 + green + blue / 256 − 32768. */
export function terrariumHeight(red: number, green: number, blue: number): number {
	return red * 256 + green + blue / 256 - 32768;
}

/** Elevation tiles are this many pixels on a side. */
export const ELEVATION_TILE_SIZE = 256;

/** Loads one terrarium tile and gives its heights in metres, with the broken pixels repaired. */
export async function loadHeights(url: string, signal?: AbortSignal): Promise<Float32Array> {
	const response = await fetch(url, { signal });
	if (!response.ok) {
		throw new Error(`Terrain tile ${response.status}`);
	}
	const context = tileContext();
	context.drawImage(await createImageBitmap(await response.blob()), 0, 0);
	const pixels = context.getImageData(0, 0, ELEVATION_TILE_SIZE, ELEVATION_TILE_SIZE).data;
	const heights = new Float32Array(ELEVATION_TILE_SIZE * ELEVATION_TILE_SIZE);
	for (let index = 0; index < heights.length; index++) {
		heights[index] = terrariumHeight(pixels[index * 4], pixels[index * 4 + 1], pixels[index * 4 + 2]);
	}
	return repairedHeights(heights, ELEVATION_TILE_SIZE);
}

/** Heights packed back into a terrarium picture, for MapLibre to draw its terrain from. */
export function heightsToPicture(heights: Float32Array): Promise<ImageBitmap> {
	const picture = new ImageData(ELEVATION_TILE_SIZE, ELEVATION_TILE_SIZE);
	heights.forEach((height, index) => {
		const packed = Math.round((height + 32768) * 256);
		picture.data[index * 4] = packed >> 16;
		picture.data[index * 4 + 1] = (packed >> 8) & 255;
		picture.data[index * 4 + 2] = packed & 255;
		picture.data[index * 4 + 3] = 255;
	});
	return createImageBitmap(picture);
}

function tileContext(): OffscreenCanvasRenderingContext2D {
	const canvas = new OffscreenCanvas(ELEVATION_TILE_SIZE, ELEVATION_TILE_SIZE);
	const context = canvas.getContext('2d', { willReadFrequently: true });
	if (!context) {
		throw new Error('No canvas');
	}
	return context;
}
