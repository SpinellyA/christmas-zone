import type { LngLat } from './cebuGeo.ts';

/** The few place names set over the map, in Overpass, so a visitor can tell where they're looking. */
export interface CityPlace {
	readonly name: string;
	readonly at: LngLat;
}

export const CITY_PLACES: readonly CityPlace[] = [
	{ name: 'Cebu City', at: { lng: 123.8955, lat: 10.2985 } },
	{ name: 'Mandaue', at: { lng: 123.936, lat: 10.338 } },
	{ name: 'Mactan', at: { lng: 123.975, lat: 10.305 } }
];
