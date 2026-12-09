import type { StyleSpecification } from 'maplibre-gl';
import { cityPalette } from '#lib/features/city-3d/cityPalette.ts';
import { OPENFREEMAP_TILEJSON } from '#lib/features/city-3d/mapSources.ts';

/** OpenFreeMap's font files, for the street and area names (Admin only: the public city sets no map labels). */
export const OPENFREEMAP_GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';

const LABEL_FONT = ['Noto Sans Regular'];
const LABEL_FONT_BOLD = ['Noto Sans Bold'];

/**
 * The Host's top-down map of Metro Cebu: the same OpenFreeMap tiles as the city, drawn flat and quiet so pins read
 * on it. Near-black land, black sea with a slate shore, roads as slate lines (the big ones brighter), faint
 * buildings close in, and labels for areas and streets in the site's soft and faint text colours.
 */
export function adminMapStyle(): StyleSpecification {
	return {
		version: 8,
		glyphs: OPENFREEMAP_GLYPHS,
		sources: {
			omt: { type: 'vector', url: OPENFREEMAP_TILEJSON }
		},
		layers: [
			{ id: 'land', type: 'background', paint: { 'background-color': '#07080b' } },
			{ id: 'sea', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': cityPalette.sky } },
			{
				id: 'shore',
				type: 'line',
				source: 'omt',
				'source-layer': 'water',
				paint: { 'line-color': cityPalette.slate, 'line-width': 1 }
			},
			{
				id: 'buildings',
				type: 'fill',
				source: 'omt',
				'source-layer': 'building',
				minzoom: 14,
				paint: { 'fill-color': '#0f1116', 'fill-outline-color': '#171a22' }
			},
			{
				id: 'roads-minor',
				type: 'line',
				source: 'omt',
				'source-layer': 'transportation',
				filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'track']]],
				minzoom: 13,
				paint: {
					'line-color': '#1f232d',
					'line-width': ['interpolate', ['linear'], ['zoom'], 13, 0.6, 17, 4]
				}
			},
			{
				id: 'roads-major',
				type: 'line',
				source: 'omt',
				'source-layer': 'transportation',
				filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary']]],
				layout: { 'line-cap': 'round', 'line-join': 'round' },
				paint: {
					'line-color': cityPalette.slate,
					'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.8, 17, 7]
				}
			},
			{
				id: 'street-names',
				type: 'symbol',
				source: 'omt',
				'source-layer': 'transportation_name',
				minzoom: 14,
				layout: {
					'symbol-placement': 'line',
					'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
					'text-font': LABEL_FONT,
					'text-size': 11
				},
				paint: {
					'text-color': 'rgba(238, 243, 255, 0.5)',
					'text-halo-color': cityPalette.sky,
					'text-halo-width': 1.2
				}
			},
			{
				id: 'area-names',
				type: 'symbol',
				source: 'omt',
				'source-layer': 'place',
				filter: ['in', ['get', 'class'], ['literal', ['suburb', 'quarter', 'neighbourhood', 'village', 'town', 'city']]],
				layout: {
					'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
					'text-font': ['match', ['get', 'class'], ['city', 'town'], ['literal', LABEL_FONT_BOLD], ['literal', LABEL_FONT]],
					'text-size': ['match', ['get', 'class'], ['city', 'town'], 15, 12],
					'text-max-width': 8
				},
				paint: {
					'text-color': 'rgba(238, 243, 255, 0.74)',
					'text-halo-color': cityPalette.sky,
					'text-halo-width': 1.4
				}
			}
		]
	};
}
