import { hashText } from '#lib/features/city-lights/seededRandom.ts';
import { nearestArea } from './cebuAreas.ts';
import type { PublicLocation } from './publicLocation.ts';

/** The blur keeps a public point at least this far from the real pin, and at most this far, in metres. */
export const BLUR_MIN_METRES = 250;
export const BLUR_MAX_METRES = 450;

const METRES_PER_DEGREE_LAT = 110_574;
const METRES_PER_DEGREE_LNG_AT_EQUATOR = 111_320;

/**
 * The demo's stand-in for the API's blur: every person has a fixed offset of their own (a direction and a distance
 * between 250 and 450 m, from their slug and a secret), so their public point never wanders when the Host nudges
 * the pin, and it can't be averaged away. The neighbourhood is named from the blurred point, so the words always
 * agree with the light the visitors see.
 */
export function blurredLocationOf(slug: string, lat: number, lng: number, secret = 'tcz-demo-blur'): PublicLocation {
	const hash = hashText(`${secret}:${slug}`);
	const angle = ((hash % 3600) / 3600) * Math.PI * 2;
	const reach = BLUR_MIN_METRES + ((hash >>> 12) % (BLUR_MAX_METRES - BLUR_MIN_METRES + 1));
	const blurredLat = lat + (Math.sin(angle) * reach) / METRES_PER_DEGREE_LAT;
	const blurredLng =
		lng + (Math.cos(angle) * reach) / (METRES_PER_DEGREE_LNG_AT_EQUATOR * Math.cos((lat * Math.PI) / 180));
	const rounded = { lat: roundTo6(blurredLat), lng: roundTo6(blurredLng) };
	return { ...rounded, area: nearestArea(rounded.lat, rounded.lng) };
}

/** How far apart two points are on the ground, in metres (fine at city scale). */
export function metresBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
	const dy = (a.lat - b.lat) * METRES_PER_DEGREE_LAT;
	const dx = (a.lng - b.lng) * METRES_PER_DEGREE_LNG_AT_EQUATOR * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
	return Math.hypot(dx, dy);
}

function roundTo6(value: number): number {
	return Math.round(value * 1e6) / 1e6;
}
