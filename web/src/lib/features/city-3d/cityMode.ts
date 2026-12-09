import type { BloomQuality } from './bloomQuality.ts';

/**
 * Which city the stage shows: the real map of Cebu with the city building itself on it, or the photo from Busay.
 * The photo is always there first (it's in the prerendered page); the map only takes over where it can be smooth
 * and is wanted, and the photo stays whenever anything about the map is in doubt.
 */
export type CityMode = 'photo' | 'map';

/** Why the stage shows what it does. */
export type CityModeReason =
	| 'map'
	| 'reduced-motion'
	| 'no-webgl2'
	| 'low-power'
	| 'save-data'
	| 'tiles-failed'
	| 'timed-out';

export interface CityModeConditions {
	readonly prefersReducedMotion: boolean;
	readonly hasWebGL2: boolean;
	/** The device check the glow uses (bloomQuality.ts): only `full` (a desktop with a real GPU) gets the map. */
	readonly deviceQuality: BloomQuality;
	/** The browser asked for less data (`navigator.connection.saveData`). */
	readonly saveData: boolean;
	/** How the map's own loading went, once it has been tried. */
	readonly mapLoad: 'not-tried' | 'loading' | 'ready' | 'tiles-failed' | 'timed-out';
}

/** The map has this long from starting to load to its first full frame; after that the photo stays. */
export const MAP_READY_TIMEOUT_MS = 14000;
/** This many tile errors before the map is ready, and it gives up. */
export const MAX_TILE_ERRORS = 4;

/** Whether the map is worth loading at all on this device. */
export function mayLoadMap(conditions: Omit<CityModeConditions, 'mapLoad'>): CityModeReason {
	if (conditions.prefersReducedMotion) {
		return 'reduced-motion';
	}
	if (!conditions.hasWebGL2) {
		return 'no-webgl2';
	}
	if (conditions.saveData) {
		return 'save-data';
	}
	return conditions.deviceQuality === 'full' ? 'map' : 'low-power';
}

export function chooseCityMode(conditions: CityModeConditions): { mode: CityMode; reason: CityModeReason } {
	const allowed = mayLoadMap(conditions);
	if (allowed !== 'map') {
		return { mode: 'photo', reason: allowed };
	}
	if (conditions.mapLoad === 'tiles-failed' || conditions.mapLoad === 'timed-out') {
		return { mode: 'photo', reason: conditions.mapLoad };
	}
	return { mode: conditions.mapLoad === 'ready' ? 'map' : 'photo', reason: 'map' };
}
