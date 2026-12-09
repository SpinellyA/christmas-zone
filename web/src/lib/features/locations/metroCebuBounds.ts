/**
 * Where a friend's pin may go: Metro Cebu, from Talisay to Consolacion and from Busay to Mactan. The API refuses
 * anything outside it (400), and so does the demo.
 */
export const PIN_BOUNDS = { south: 10.2, north: 10.45, west: 123.8, east: 124.05 } as const;

export function isInsideMetroCebu(lat: number, lng: number): boolean {
	return (
		Number.isFinite(lat) &&
		Number.isFinite(lng) &&
		lat >= PIN_BOUNDS.south &&
		lat <= PIN_BOUNDS.north &&
		lng >= PIN_BOUNDS.west &&
		lng <= PIN_BOUNDS.east
	);
}
