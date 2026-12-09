import type { LngLat } from './cebuGeo.ts';

/**
 * Where the map's camera stands: up on the Busay ridge behind the TCZ House, looking south-south-east down over
 * Lahug and IT Park to downtown, the Mactan channel and Mactan, with the House low in the frame.
 */
export interface MapCamera {
	readonly center: [number, number];
	readonly zoom: number;
	readonly pitch: number;
	readonly bearing: number;
}

/** The ground point in the middle of the view. */
const LOOK_AT: LngLat = { lng: 123.9005, lat: 10.3405 };
/** The zoom for a view this many CSS pixels tall; shorter views zoom out to keep the same sweep of city. */
const BASE_ZOOM = 13.3;
const BASE_HEIGHT = 440;
const PITCH = 76;
const BEARING = 152;

export function cameraFor(width: number, height: number): MapCamera {
	const tall = Math.max(160, height);
	// A view narrower than the landing band's shape would crop the city's sides: zoom out a little for it.
	const narrowness = Math.max(0, Math.log2((tall * 3.2) / Math.max(320, width)));
	// A very wide band (the TV's) has room to spare at the sides: step in closer, a little toward the House.
	const wideness = Math.min(1, Math.max(0, (width / tall - 3.3) / 2));
	return {
		center: [LOOK_AT.lng - 0.0015 * wideness, LOOK_AT.lat + 0.003 * wideness],
		zoom: BASE_ZOOM + Math.log2(tall / BASE_HEIGHT) - narrowness * 0.8 + 0.38 * wideness,
		pitch: PITCH,
		bearing: BEARING
	};
}
