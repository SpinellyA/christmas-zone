/**
 * The neighbourhoods a friend can be "around": a small table of Metro Cebu's well-known areas and a point near
 * the middle of each. The demo names a pin by the nearest one, as the API does with its own table.
 */
export interface CebuArea {
	readonly name: string;
	readonly lat: number;
	readonly lng: number;
}

export const CEBU_AREAS: readonly CebuArea[] = [
	{ name: 'Banilad', lat: 10.344, lng: 123.911 },
	{ name: 'IT Park', lat: 10.33, lng: 123.9058 },
	{ name: 'Lahug', lat: 10.333, lng: 123.896 },
	{ name: 'Mabolo', lat: 10.317, lng: 123.915 },
	{ name: 'the Business Park', lat: 10.3185, lng: 123.9055 },
	{ name: 'Fuente', lat: 10.3105, lng: 123.8925 },
	{ name: 'Guadalupe', lat: 10.322, lng: 123.88 },
	{ name: 'Labangon', lat: 10.299, lng: 123.88 },
	{ name: 'downtown Cebu', lat: 10.296, lng: 123.9 },
	{ name: 'Pardo', lat: 10.283, lng: 123.854 },
	{ name: 'the SRP', lat: 10.275, lng: 123.882 },
	{ name: 'Talisay', lat: 10.245, lng: 123.849 },
	{ name: 'Talamban', lat: 10.37, lng: 123.915 },
	{ name: 'Busay', lat: 10.372, lng: 123.879 },
	{ name: 'Mandaue', lat: 10.338, lng: 123.936 },
	{ name: 'Consolacion', lat: 10.378, lng: 123.957 },
	{ name: 'Mactan', lat: 10.31, lng: 123.97 },
	{ name: 'Cordova', lat: 10.256, lng: 123.948 }
];

/** The area whose middle is closest to a point (distances on the ground, so east-west isn't stretched). */
export function nearestArea(lat: number, lng: number): string {
	const squeeze = Math.cos((lat * Math.PI) / 180);
	let best = CEBU_AREAS[0];
	let bestDistance = Number.POSITIVE_INFINITY;
	for (const area of CEBU_AREAS) {
		const distance = Math.hypot(area.lat - lat, (area.lng - lng) * squeeze);
		if (distance < bestDistance) {
			best = area;
			bestDistance = distance;
		}
	}
	return best.name;
}
