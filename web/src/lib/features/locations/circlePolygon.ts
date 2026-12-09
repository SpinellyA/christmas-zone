/** A ring of points around a centre, `radius` metres out, closed (first point repeated), as [lng, lat] pairs. */
export function circleRing(centre: { lat: number; lng: number }, radius: number, steps = 48): [number, number][] {
	const latPerMetre = 1 / 110_574;
	const lngPerMetre = 1 / (111_320 * Math.cos((centre.lat * Math.PI) / 180));
	const ring: [number, number][] = [];
	for (let step = 0; step <= steps; step++) {
		const angle = (step / steps) * Math.PI * 2;
		ring.push([centre.lng + Math.cos(angle) * radius * lngPerMetre, centre.lat + Math.sin(angle) * radius * latPerMetre]);
	}
	return ring;
}
