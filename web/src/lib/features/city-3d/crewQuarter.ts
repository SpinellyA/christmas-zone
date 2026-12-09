import { seededRandom } from '#lib/features/city-lights/seededRandom.ts';
import { toLocal, type LngLat, type LocalPoint } from './cebuGeo.ts';

/**
 * Where the friends' towers stand. The crew's towers are spread over the real skyline, a few in each of Cebu's tall
 * districts (IT Park straight down the hill from the TCZ House, the Business Park, Fuente, downtown, Banilad,
 * Mandaue, Mactan), so each one reads as a landmark of its own rather than a cluster. On the photo they're real
 * towers across downtown. Each friend gets the same lot number in both (crewTowers.ts), picked from their slug.
 */

/** How many friends' towers fit. The guest list is twelve; there's room for more. */
export const CREW_LOT_COUNT = 20;

/** The districts the lots are shared between, and how many each holds (adding up to CREW_LOT_COUNT). */
export const CREW_DISTRICTS: readonly { readonly centre: LngLat; readonly lots: number }[] = [
	{ centre: { lng: 123.9058, lat: 10.33 }, lots: 4 },
	{ centre: { lng: 123.9055, lat: 10.3185 }, lots: 4 },
	{ centre: { lng: 123.8925, lat: 10.3105 }, lots: 3 },
	{ centre: { lng: 123.8995, lat: 10.2975 }, lots: 2 },
	{ centre: { lng: 123.9135, lat: 10.3405 }, lots: 2 },
	{ centre: { lng: 123.9345, lat: 10.3315 }, lots: 3 },
	{ centre: { lng: 123.9585, lat: 10.3135 }, lots: 2 }
];

/** A friend's tower stands on a square this wide, in metres; the fill buildings keep this far off its middle. */
export const CREW_TOWER_WIDTH = 30;
export const CREW_LOT_CLEARANCE = 40;
/** A storey of a friend's tower, in metres (drawn a little tall, so the towers stand out over the fill). */
export const CREW_STOREY_METRES = 10;
/** How far a district's lots sit from its middle, in metres. */
const DISTRICT_RADIUS = 260;

/** The lots on the local plane: around each district's middle, the same on every device. */
export function crewLots(): LocalPoint[] {
	const random = seededRandom('tcz-crew-quarter');
	return CREW_DISTRICTS.flatMap((district) => {
		const centre = toLocal(district.centre);
		const turn = random() * Math.PI * 2;
		return Array.from({ length: district.lots }, (_, index) => {
			const angle = turn + (index / district.lots) * Math.PI * 2;
			const reach = district.lots === 1 ? 0 : DISTRICT_RADIUS * (0.7 + random() * 0.5);
			return { x: centre.x + Math.cos(angle) * reach, y: centre.y + Math.sin(angle) * reach };
		});
	});
}

/** A point on the photo, as a share of the full original image's width (u) and height (v, from the top). */
export interface PhotoPoint {
	readonly u: number;
	readonly v: number;
}

/**
 * Real towers on the photo, picked by eye, one per lot. All of them sit inside the phone crop (photoFrame.ts),
 * so every friend is on screen on a phone too.
 */
export const CREW_PHOTO_SPOTS: readonly PhotoPoint[] = [
	{ u: 0.416, v: 0.614 },
	{ u: 0.472, v: 0.553 },
	{ u: 0.519, v: 0.562 },
	{ u: 0.566, v: 0.605 },
	{ u: 0.619, v: 0.609 },
	{ u: 0.663, v: 0.675 },
	{ u: 0.69, v: 0.562 },
	{ u: 0.738, v: 0.576 },
	{ u: 0.775, v: 0.534 },
	{ u: 0.344, v: 0.511 },
	{ u: 0.275, v: 0.581 },
	{ u: 0.37, v: 0.6 },
	{ u: 0.6, v: 0.55 },
	{ u: 0.53, v: 0.63 },
	{ u: 0.715, v: 0.62 },
	{ u: 0.45, v: 0.66 },
	{ u: 0.3, v: 0.53 },
	{ u: 0.64, v: 0.58 },
	{ u: 0.505, v: 0.595 },
	{ u: 0.755, v: 0.61 }
];

/** The TCZ House on the photo: a light on the Busay ridge in the foreground. */
export const HOUSE_PHOTO_SPOT: PhotoPoint = { u: 0.233, v: 0.836 };
