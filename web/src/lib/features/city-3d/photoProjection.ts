import type { LngLat } from './cebuGeo.ts';
import type { PhotoPoint } from './crewQuarter.ts';

/**
 * Where a real place lands on the poster photo ("WikiNights Cebu – Tops Lookout (001)"), so a friend's pin sits over
 * their part of the city.
 *
 * The photo was taken from Tops Lookout, high on the Busay ridge, looking south-east over Cebu City to the Mactan
 * channel. A place's side-to-side position follows the direction you'd look to see it (its bearing from the
 * lookout), and its height in the picture follows how steeply you'd look down at it (the lookout's height over its
 * distance): near places sit low in the frame, far ones crowd up toward the horizon. The two straight lines between
 * those angles and the picture are fitted by least squares to landmarks recognised in the photo (below), and the
 * fit is checked in the tests. Lens distortion and terrain are folded into the fit; it is good to a few percent of
 * the frame, which is plenty for a pin that is blurred by 400 m anyway.
 */

/** Tops Lookout, Busay: where the photographer stood, and how high above the sea. */
export const PHOTO_VIEWPOINT: LngLat = { lng: 123.8693, lat: 10.3733 };
export const PHOTO_VIEWPOINT_HEIGHT = 610;
/** Roughly the middle of the view; the fit absorbs any error in it. */
const HEADING_DEGREES = 140;
/** Bearings further than this from the middle are held at it, so the far edges don't run off to infinity. */
const MAX_TURN_DEGREES = 60;

/** A landmark recognised in the photo: where it is, and where it shows on the original image (shares, v from the top). */
export interface PhotoControlPoint {
	readonly name: string;
	readonly at: LngLat;
	/** How high its lights stand above the sea, in metres (roughly). */
	readonly height: number;
	readonly spot: PhotoPoint;
}

/**
 * The landmarks, read off the photo by eye (u across the whole original, v down it; the wide crop starts at v 0.3):
 * - the floodlit container cranes of the North Harbour, the brightest strip on the water right of centre;
 * - the gold-lit Provincial Capitol, low on the right among the downtown towers;
 * - the IT Park towers, the tall cluster just right of the middle;
 * - the Business Park (Ayala) towers, the dense high-rises beyond them;
 * - Fuente Osmeña's towers and their glare at the right edge;
 * - Mandaue's waterfront and port, the lit shore on the far left, near the bridges;
 * - Mactan airport's apron lights, up on the far shore at the left.
 */
export const PHOTO_CONTROL_POINTS: readonly PhotoControlPoint[] = [
	{ name: 'North Harbour cranes', at: { lng: 123.915, lat: 10.305 }, height: 25, spot: { u: 0.64, v: 0.51 } },
	{ name: 'Provincial Capitol', at: { lng: 123.8915, lat: 10.3165 }, height: 40, spot: { u: 0.857, v: 0.608 } },
	{ name: 'IT Park towers', at: { lng: 123.9058, lat: 10.33 }, height: 120, spot: { u: 0.51, v: 0.58 } },
	{ name: 'Business Park towers', at: { lng: 123.9055, lat: 10.3185 }, height: 120, spot: { u: 0.65, v: 0.566 } },
	{ name: 'Fuente Osmeña', at: { lng: 123.8925, lat: 10.3105 }, height: 60, spot: { u: 0.93, v: 0.58 } },
	{ name: 'Mandaue waterfront', at: { lng: 123.945, lat: 10.322 }, height: 10, spot: { u: 0.15, v: 0.489 } },
	{ name: 'Mactan airport', at: { lng: 123.979, lat: 10.3075 }, height: 10, spot: { u: 0.13, v: 0.447 } }
];

/** The fitted lines: u = uAt + uPerTurn · tan(turn); v = vAt + vPerDip · (height drop / distance). */
export interface PhotoProjection {
	readonly uAt: number;
	readonly uPerTurn: number;
	readonly vAt: number;
	readonly vPerDip: number;
}

const METRES_PER_DEGREE_LAT = 110_574;
const METRES_PER_DEGREE_LNG = 111_320 * Math.cos((PHOTO_VIEWPOINT.lat * Math.PI) / 180);

/** How far to turn from the middle of the view to face a place (tangent), and how steeply to look down (tangent). */
export function viewAngles(at: LngLat, height = 20): { turn: number; dip: number } {
	const east = (at.lng - PHOTO_VIEWPOINT.lng) * METRES_PER_DEGREE_LNG;
	const north = (at.lat - PHOTO_VIEWPOINT.lat) * METRES_PER_DEGREE_LAT;
	const bearing = (Math.atan2(east, north) * 180) / Math.PI;
	let turn = bearing - HEADING_DEGREES;
	turn = ((((turn + 180) % 360) + 360) % 360) - 180;
	turn = Math.max(-MAX_TURN_DEGREES, Math.min(MAX_TURN_DEGREES, turn));
	const distance = Math.max(400, Math.hypot(east, north));
	return {
		turn: Math.tan((turn * Math.PI) / 180),
		dip: Math.max(0, PHOTO_VIEWPOINT_HEIGHT - height) / distance
	};
}

/** The least-squares straight line through some points. */
function fitLine(points: readonly { x: number; y: number }[]): { at: number; per: number } {
	const count = points.length;
	const meanX = points.reduce((sum, point) => sum + point.x, 0) / count;
	const meanY = points.reduce((sum, point) => sum + point.y, 0) / count;
	const spread = points.reduce((sum, point) => sum + (point.x - meanX) ** 2, 0);
	const together = points.reduce((sum, point) => sum + (point.x - meanX) * (point.y - meanY), 0);
	const per = spread === 0 ? 0 : together / spread;
	return { at: meanY - per * meanX, per };
}

export function fitPhotoProjection(points: readonly PhotoControlPoint[]): PhotoProjection {
	const angles = points.map((point) => ({ point, ...viewAngles(point.at, point.height) }));
	const across = fitLine(angles.map(({ turn, point }) => ({ x: turn, y: point.spot.u })));
	const down = fitLine(angles.map(({ dip, point }) => ({ x: dip, y: point.spot.v })));
	return { uAt: across.at, uPerTurn: across.per, vAt: down.at, vPerDip: down.per };
}

export const PHOTO_PROJECTION: PhotoProjection = fitPhotoProjection(PHOTO_CONTROL_POINTS);

/** Where a place lands on the original photo (not held to any crop; see `spotOnCrop` for that). */
export function photoSpotOf(at: LngLat, height = 20, projection: PhotoProjection = PHOTO_PROJECTION): PhotoPoint {
	const { turn, dip } = viewAngles(at, height);
	return { u: projection.uAt + projection.uPerTurn * turn, v: projection.vAt + projection.vPerDip * dip };
}
