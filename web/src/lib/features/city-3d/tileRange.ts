import { mercatorX, mercatorY, type GeoBounds } from './cebuGeo.ts';

/** One map tile's place in the world's grid. */
export interface TileAddress {
	readonly z: number;
	readonly x: number;
	readonly y: number;
}

/** Every tile over `bounds` at one zoom. */
export function tilesOver(bounds: GeoBounds, zoom: number): TileAddress[] {
	const scale = 2 ** zoom;
	const tiles: TileAddress[] = [];
	for (let x = Math.floor(mercatorX(bounds.west) * scale); x <= Math.floor(mercatorX(bounds.east) * scale); x++) {
		for (let y = Math.floor(mercatorY(bounds.north) * scale); y <= Math.floor(mercatorY(bounds.south) * scale); y++) {
			tiles.push({ z: zoom, x, y });
		}
	}
	return tiles;
}

export function tileUrl(template: string, tile: TileAddress): string {
	return template.replace('{z}', String(tile.z)).replace('{x}', String(tile.x)).replace('{y}', String(tile.y));
}
