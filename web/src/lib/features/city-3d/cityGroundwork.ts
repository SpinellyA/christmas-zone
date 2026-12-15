import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';
import type { GeoBounds } from './cebuGeo.ts';
import type { TileFeature } from './tileFeatures.ts';
import { tilesOver, tileUrl, type TileAddress } from './tileRange.ts';

/** The tile layers the city's own buildings are laid out from. */
const LAYERS = ['transportation', 'landuse', 'water', 'building'] as const;
export type GroundworkLayer = (typeof LAYERS)[number];

/** The shallowest zoom whose tiles carry every side street. */
const STREET_ZOOM = 13;

/**
 * The streets, water and land use of the whole metro, at one level of detail. The map itself only holds the tiles the
 * camera has looked at, and far ones come without their side streets, so a city laid out from those stops
 * dead at a tile's edge (it used to, at Mandaue). This reads the same tiles for everywhere, once.
 */
export class CityGroundwork {
	readonly #features: Readonly<Record<GroundworkLayer, TileFeature[]>> = {
		transportation: [],
		landuse: [],
		water: [],
		building: []
	};

	/** Loads every tile over `bounds`. Tiles that fail are left out; null when none came. */
	static async load(urlTemplate: string, bounds: GeoBounds): Promise<CityGroundwork | null> {
		const groundwork = new CityGroundwork();
		const loads = await Promise.allSettled(
			tilesOver(bounds, STREET_ZOOM).map(async (tile) => {
				const response = await fetch(tileUrl(urlTemplate, tile));
				if (!response.ok) {
					throw new Error(`Map tile ${response.status}`);
				}
				groundwork.add(await response.arrayBuffer(), tile);
			})
		);
		return loads.some((load) => load.status === 'fulfilled') ? groundwork : null;
	}

	/** Reads one vector tile's features in longitude and latitude. */
	add(data: ArrayBuffer, tile: TileAddress): void {
		const { layers } = new VectorTile(new Pbf(data));
		for (const name of LAYERS) {
			const layer = layers[name];
			for (let index = 0; index < (layer?.length ?? 0); index++) {
				const { geometry, properties } = layer.feature(index).toGeoJSON(tile.x, tile.y, tile.z);
				if ('coordinates' in geometry) {
					this.#features[name].push({ geometry, properties });
				}
			}
		}
	}

	features(layer: GroundworkLayer): readonly TileFeature[] {
		return this.#features[layer];
	}
}
