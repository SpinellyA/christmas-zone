import { METRO_CEBU } from './cebuGeo.ts';

/**
 * Where the map's tiles come from, and how much of them it may load. Both sources are free and keyless; neither
 * promises uptime, so the photo stays up whenever they fail (cityMode.ts).
 */

/** OpenFreeMap's TileJSON for the whole planet; its `tiles` URL carries the current build's version. */
export const OPENFREEMAP_TILEJSON = 'https://tiles.openfreemap.org/planet';
/** Mapzen's terrarium elevation tiles on AWS Open Data. */
export const TERRARIUM_TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';

export const MAP_SOURCE_LIMITS = {
	/** OpenMapTiles' buildings are complete at 14; nothing deeper is ever requested. */
	vectorMaxZoom: 14,
	/** The Busay ridge reads fine from 11 (about 75 m a pixel): a few PNGs instead of dozens at deeper zooms. */
	demMaxZoom: 11,
	/** The camera never zooms out or in past these. */
	minZoom: 11,
	maxZoom: 15
} as const;

/** Metro Cebu as [west, south, east, north]: tiles outside it are never requested. */
export function cebuGeoBox(): [number, number, number, number] {
	return [METRO_CEBU.west, METRO_CEBU.south, METRO_CEBU.east, METRO_CEBU.north];
}

/**
 * The terrain reaches a little past the city's box, so the hills at the view's edge never drop off a cliff where
 * the elevation tiles stop.
 */
export function terrainGeoBox(): [number, number, number, number] {
	return [METRO_CEBU.west - 0.15, METRO_CEBU.south - 0.1, METRO_CEBU.east + 0.1, METRO_CEBU.north + 0.1];
}

/** The hosts the map's data comes from (to block them in tests, or to measure what they cost). */
export const MAP_TILE_HOSTS = ['tiles.openfreemap.org', 's3.amazonaws.com'] as const;
