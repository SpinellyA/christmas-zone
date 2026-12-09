import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl';
import { cebuGeoBox, MAP_SOURCE_LIMITS, terrainGeoBox } from './mapSources.ts';
import { creditHtml, OSM_CREDIT, TERRAIN_CREDIT, TILES_CREDIT } from './cityAttribution.ts';
import { cityPalette } from './cityPalette.ts';
import { RISING_BAND } from './cityBuild.ts';

/**
 * The night style for the real Cebu: black land and a blacker sea with a slate hairline for the coast, the Busay
 * ridge from the terrain tiles, every road a sodium-lit line (the big roads brighter, with a tight glow, because
 * street lamps are lights), and OSM's own buildings as dark blocks with lit windows. No labels: the few place names
 * are set in Overpass over the map, so no font files are loaded.
 */

/** The id of the generated window pattern on OSM's building walls (windowPattern.ts). */
export const WINDOW_PATTERN_ID = 'tcz-windows';
export const BUILDINGS_LAYER = 'osm-buildings';

const MAJOR_ROADS = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'];
const MINOR_ROADS = ['minor', 'service'];

export interface NightStyleSources {
	/** The vector tile URLs from OpenFreeMap's TileJSON. */
	readonly vectorTiles: readonly string[];
	/** The terrarium elevation tile URL template. */
	readonly demTiles: readonly string[];
}

/** Terrain is drawn this much taller than life, so the Busay ridge reads from above. */
export const TERRAIN_EXAGGERATION = 1.25;

export function nightStyle(sources: NightStyleSources, built = 1): StyleSpecification {
	return {
		version: 8,
		sources: {
			omt: {
				type: 'vector',
				tiles: [...sources.vectorTiles],
				bounds: cebuGeoBox(),
				minzoom: 0,
				maxzoom: MAP_SOURCE_LIMITS.vectorMaxZoom,
				attribution: `${creditHtml(TILES_CREDIT)} ${creditHtml(OSM_CREDIT)}`
			},
			dem: {
				type: 'raster-dem',
				tiles: [...sources.demTiles],
				encoding: 'terrarium',
				tileSize: 256,
				bounds: terrainGeoBox(),
				maxzoom: MAP_SOURCE_LIMITS.demMaxZoom,
				attribution: creditHtml(TERRAIN_CREDIT)
			}
		},
		terrain: { source: 'dem', exaggeration: TERRAIN_EXAGGERATION },
		sky: {
			'sky-color': cityPalette.sky,
			'horizon-color': cityPalette.sky,
			'fog-color': cityPalette.sky,
			'sky-horizon-blend': 0,
			'horizon-fog-blend': 0.2,
			'fog-ground-blend': 0.75,
			'atmosphere-blend': 0
		},
		light: { anchor: 'map', color: '#c8d2ff', intensity: 0.18, position: [1.2, 210, 35] },
		layers: [
			{ id: 'land', type: 'background', paint: { 'background-color': cityPalette.land } },
			{
				id: 'ridges',
				type: 'hillshade',
				source: 'dem',
				paint: {
					'hillshade-shadow-color': '#000000',
					'hillshade-highlight-color': '#151922',
					'hillshade-accent-color': '#000000',
					'hillshade-exaggeration': 0.55,
					'hillshade-illumination-direction': 300
				}
			},
			{ id: 'sea', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': cityPalette.sky } },
			{
				id: 'shore',
				type: 'line',
				source: 'omt',
				'source-layer': 'water',
				paint: { 'line-color': cityPalette.slate, 'line-width': 1 }
			},
			{
				id: 'roads-minor',
				type: 'line',
				source: 'omt',
				'source-layer': 'transportation',
				filter: ['in', ['get', 'class'], ['literal', MINOR_ROADS]],
				// Side streets are chains of lamps, not lines: round dots a few widths apart.
				layout: { 'line-cap': 'round', 'line-join': 'round' },
				paint: {
					'line-color': cityPalette.sodium,
					'line-opacity': 0.5,
					'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.6, 15, 1.6],
					'line-dasharray': [0, 3.2]
				}
			},
			{
				id: 'roads-major-glow',
				type: 'line',
				source: 'omt',
				'source-layer': 'transportation',
				filter: ['in', ['get', 'class'], ['literal', MAJOR_ROADS]],
				paint: {
					'line-color': cityPalette.sodium,
					'line-opacity': 0.16,
					'line-width': ['interpolate', ['linear'], ['zoom'], 11, 2.5, 15, 9],
					'line-blur': ['interpolate', ['linear'], ['zoom'], 11, 2, 15, 6]
				}
			},
			{
				id: 'roads-major',
				type: 'line',
				source: 'omt',
				'source-layer': 'transportation',
				filter: ['in', ['get', 'class'], ['literal', MAJOR_ROADS]],
				// The big roads: a dense chain of sodium lamps over their faint glow.
				layout: { 'line-cap': 'round', 'line-join': 'round' },
				paint: {
					'line-color': cityPalette.sodiumCore,
					'line-width': ['interpolate', ['linear'], ['zoom'], 11, 1, 15, 2.4],
					'line-dasharray': [0, 1.8]
				}
			},
			{
				id: BUILDINGS_LAYER,
				type: 'fill-extrusion',
				source: 'omt',
				'source-layer': 'building',
				minzoom: 13,
				filter: ['!=', ['get', 'hide_3d'], true],
				paint: {
					'fill-extrusion-pattern': WINDOW_PATTERN_ID,
					'fill-extrusion-height': risenHeight('render_height', built),
					'fill-extrusion-base': risenHeight('render_min_height', built),
					'fill-extrusion-opacity': 1,
					'fill-extrusion-vertical-gradient': false
				}
			}
		]
	};
}

/**
 * An OSM building's height at a built share: the same rule as the fill buildings (cityBuild.ts storeysStanding),
 * with a rank made from its own height, since the tiles carry no steady id. OSM's heights are drawn 1.4x, like the
 * fill, so the city stands up from Busay.
 */
export function risenHeight(property: 'render_height' | 'render_min_height', built: number): ExpressionSpecification {
	const height: ExpressionSpecification = ['*', ['coalesce', ['get', property], 0], 1.4];
	const rank: ExpressionSpecification = [
		'%',
		['+', ['*', ['coalesce', ['get', 'render_height'], 4], 0.6180339], 0.137],
		1
	];
	const rise: ExpressionSpecification = [
		'max',
		0,
		['min', 1, ['+', 1, ['/', ['-', built, rank], RISING_BAND]]]
	];
	return ['*', height, rise];
}
