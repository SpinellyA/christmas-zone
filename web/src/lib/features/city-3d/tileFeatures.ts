import { toLocal, type LocalPoint } from './cebuGeo.ts';
import type { RoadLine } from './fillBuildings.ts';
import type { Rings } from './planeGeometry.ts';

/**
 * Turns features read from the map's vector tiles (OpenMapTiles schema, as GeoJSON in longitude and latitude) into
 * shapes on the local plane, for the fill buildings.
 */

/** The bit of a GeoJSON feature this needs. */
export interface TileFeature {
	readonly geometry: { readonly type: string; readonly coordinates: unknown };
	readonly properties: Readonly<Record<string, unknown>> | null;
}

/** How wide each class of road is, from its centre line to its edge, in metres. Paths and tracks get no lots. */
export const ROAD_HALF_WIDTH: Readonly<Record<string, number>> = {
	motorway: 12,
	trunk: 11,
	primary: 9,
	secondary: 7.5,
	tertiary: 6,
	minor: 4.5,
	service: 3
};

/** The land use classes that have buildings on them. */
export const URBAN_CLASSES = ['residential', 'commercial', 'industrial', 'retail'] as const;

type Position = readonly [number, number];

function toLine(coordinates: readonly Position[]): LocalPoint[] {
	return coordinates.map(([lng, lat]) => toLocal({ lng, lat }));
}

export function roadsFrom(features: readonly TileFeature[]): RoadLine[] {
	const roads: RoadLine[] = [];
	for (const feature of features) {
		const halfWidth = ROAD_HALF_WIDTH[String(feature.properties?.class ?? '')];
		if (halfWidth === undefined) {
			continue;
		}
		const { type, coordinates } = feature.geometry;
		if (type === 'LineString') {
			roads.push({ points: toLine(coordinates as Position[]), halfWidth });
		} else if (type === 'MultiLineString') {
			(coordinates as Position[][]).forEach((line) => roads.push({ points: toLine(line), halfWidth }));
		}
	}
	return roads;
}

/** Polygons and multipolygons, each as its rings on the local plane. */
export function areasFrom(features: readonly TileFeature[], classes?: readonly string[]): Rings[] {
	const areas: Rings[] = [];
	for (const feature of features) {
		if (classes && !classes.includes(String(feature.properties?.class ?? ''))) {
			continue;
		}
		const { type, coordinates } = feature.geometry;
		if (type === 'Polygon') {
			areas.push((coordinates as Position[][]).map(toLine));
		} else if (type === 'MultiPolygon') {
			(coordinates as Position[][][]).forEach((polygon) => areas.push(polygon.map(toLine)));
		}
	}
	return areas;
}
