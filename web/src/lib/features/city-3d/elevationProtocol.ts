import maplibregl from 'maplibre-gl';
import { heightsToPicture, loadHeights } from './elevationTile.ts';

/** A tile address with this in front goes through the repair (elevationRepair.ts) before MapLibre sees it. */
const SCHEME = 'tcz-elevation';

/** The address MapLibre should use for a terrarium tile URL template, so it gets the repaired tiles. */
export function repairedTilesUrl(urlTemplate: string): string {
	return `${SCHEME}://${urlTemplate}`;
}

/** Teaches MapLibre the repaired elevation tiles. Safe to call for every map. */
export function registerElevationProtocol(): void {
	maplibregl.addProtocol(SCHEME, async ({ url }, abort) => ({
		data: await heightsToPicture(await loadHeights(url.slice(SCHEME.length + 3), abort.signal))
	}));
}
