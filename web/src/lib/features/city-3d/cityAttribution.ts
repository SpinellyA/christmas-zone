/**
 * Who made the city: the map data, the tiles, the terrain and the photo. Shown on the stage under whichever city is
 * up, and in full in the landing page's footer.
 */
export interface CreditLink {
	readonly text: string;
	readonly href: string | null;
}

/** One credit: a line of linked words. */
export type Credit = readonly CreditLink[];

export const OSM_CREDIT: Credit = [
	{ text: '© OpenStreetMap contributors', href: 'https://www.openstreetmap.org/copyright' }
];

export const TILES_CREDIT: Credit = [
	{ text: 'OpenFreeMap', href: 'https://openfreemap.org' },
	{ text: '© OpenMapTiles', href: 'https://www.openmaptiles.org/' }
];

export const TERRAIN_CREDIT: Credit = [
	{ text: 'Terrain: Mapzen Terrain Tiles on AWS Open Data', href: 'https://registry.opendata.aws/terrain-tiles/' },
	{
		text: '(SRTM, GMTED2010, ETOPO1 and others)',
		href: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md'
	}
];

export const PHOTO_SOURCE = 'https://commons.wikimedia.org/wiki/File:WikiNights_Cebu_-_Tops_Lookout_(001).jpg';

export const PHOTO_CREDIT: Credit = [
	{ text: 'Photo:', href: null },
	{ text: '“WikiNights Cebu – Tops Lookout (001)”', href: PHOTO_SOURCE },
	{ text: 'by Bjeweld,', href: null },
	{ text: 'CC BY-SA 4.0', href: 'https://creativecommons.org/licenses/by-sa/4.0/' },
	{ text: '(cropped and darkened)', href: null }
];

/** What the stage credits under the map: the data, the tiles and the terrain. */
export const MAP_CREDITS: readonly Credit[] = [OSM_CREDIT, TILES_CREDIT, TERRAIN_CREDIT];

/** Everything, for the footer. */
export const ALL_CITY_CREDITS: readonly Credit[] = [PHOTO_CREDIT, ...MAP_CREDITS];

/** The map's source attribution as HTML, as MapLibre keeps it with each source. */
export function creditHtml(credit: Credit): string {
	return credit
		.map((link) => (link.href ? `<a href="${link.href}" target="_blank" rel="noopener">${link.text}</a>` : link.text))
		.join(' ');
}
