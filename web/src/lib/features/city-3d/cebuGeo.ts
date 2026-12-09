/**
 * Where things are in the real Cebu, and the flat "local" plane the city's own buildings are laid out on:
 * metres east (x) and north (y) of a fixed origin in the middle of Metro Cebu. The plane is web mercator scaled to
 * metres at the origin, so a point placed here lands exactly where MapLibre draws the same longitude and latitude.
 */

export interface LngLat {
	readonly lng: number;
	readonly lat: number;
}

/** Metres east (x) and north (y) of the city origin. */
export interface LocalPoint {
	readonly x: number;
	readonly y: number;
}

export interface GeoBounds {
	readonly west: number;
	readonly south: number;
	readonly east: number;
	readonly north: number;
}

/** The middle of Metro Cebu, between downtown, the Business Park and the channel: the local plane's (0, 0). */
export const CITY_ORIGIN: LngLat = { lng: 123.905, lat: 10.318 };

/** Metro Cebu: Talisay to Consolacion, Busay to Mactan. The map never loads or shows anything outside it. */
export const METRO_CEBU: GeoBounds = { west: 123.8, south: 10.22, east: 124.04, north: 10.43 };

/** The TCZ House, up on the Busay ridge (Plaza Housing). Approximate, on purpose: it's a friend's home. */
export const TCZ_HOUSE: LngLat = { lng: 123.8865, lat: 10.3625 };

const EARTH_CIRCUMFERENCE = 40075016.686;

/** Web mercator x, 0 to 1 around the world. */
export function mercatorX(lng: number): number {
	return (180 + lng) / 360;
}

/** Web mercator y, 0 (north) to 1 (south). */
export function mercatorY(lat: number): number {
	return (180 - (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))) / 360;
}

/** How many metres one mercator unit spans at a latitude. */
export function metresPerMercatorUnit(lat: number): number {
	return EARTH_CIRCUMFERENCE * Math.cos((lat * Math.PI) / 180);
}

const ORIGIN_X = mercatorX(CITY_ORIGIN.lng);
const ORIGIN_Y = mercatorY(CITY_ORIGIN.lat);
const SCALE = metresPerMercatorUnit(CITY_ORIGIN.lat);

/** A longitude and latitude on the local plane, in metres from the origin. */
export function toLocal(point: LngLat): LocalPoint {
	return {
		x: (mercatorX(point.lng) - ORIGIN_X) * SCALE,
		y: -(mercatorY(point.lat) - ORIGIN_Y) * SCALE
	};
}

/** The other way round: a point of the local plane as a longitude and latitude. */
export function fromLocal(point: LocalPoint): LngLat {
	const x = point.x / SCALE + ORIGIN_X;
	const y = -point.y / SCALE + ORIGIN_Y;
	const lng = x * 360 - 180;
	const lat = (360 / Math.PI) * Math.atan(Math.exp(((180 - y * 360) * Math.PI) / 180)) - 90;
	return { lng, lat };
}

/** The origin in mercator units, and how many mercator units one local metre is: for the GPU's model matrix. */
export const LOCAL_FRAME = { originX: ORIGIN_X, originY: ORIGIN_Y, unitsPerMetre: 1 / SCALE } as const;

export function isInBounds(point: LngLat, bounds: GeoBounds): boolean {
	return point.lng >= bounds.west && point.lng <= bounds.east && point.lat >= bounds.south && point.lat <= bounds.north;
}

/** Metro Cebu's bounds on the local plane. */
export function localBounds(bounds: GeoBounds): { minX: number; minY: number; maxX: number; maxY: number } {
	const southWest = toLocal({ lng: bounds.west, lat: bounds.south });
	const northEast = toLocal({ lng: bounds.east, lat: bounds.north });
	return { minX: southWest.x, minY: southWest.y, maxX: northEast.x, maxY: northEast.y };
}
