/**
 * The edge of the Busay hill in the foreground of the overlook: the ground the viewer stands on, drawn as one
 * hairline over a black silhouette (the same line as the ridge in the House section's drawing).
 * Points are fractions of the field, left to right; y = 1 is the bottom edge.
 */
export const BUSAY_RIDGE: readonly { readonly x: number; readonly y: number }[] = [
	{ x: 0, y: 0.69 },
	{ x: 0.04, y: 0.655 },
	{ x: 0.08, y: 0.628 },
	{ x: 0.12, y: 0.612 },
	{ x: 0.16, y: 0.606 },
	{ x: 0.2, y: 0.61 },
	{ x: 0.24, y: 0.626 },
	{ x: 0.28, y: 0.655 },
	{ x: 0.32, y: 0.696 },
	{ x: 0.36, y: 0.748 },
	{ x: 0.4, y: 0.805 },
	{ x: 0.44, y: 0.862 },
	{ x: 0.48, y: 0.918 },
	{ x: 0.52, y: 0.966 },
	{ x: 0.55, y: 1 }
];

/** Where the TCZ House sits: on the crest of the ridge. */
export const HOUSE_ON_RIDGE = { x: 0.16, y: 0.598 } as const;

/** The ridge's height at `x`, or null where the hill has dropped out of view (the open city to the right). */
export function ridgeYAt(x: number): number | null {
	const last = BUSAY_RIDGE[BUSAY_RIDGE.length - 1];
	if (x < 0 || x > last.x) {
		return null;
	}
	for (let index = 1; index < BUSAY_RIDGE.length; index++) {
		const left = BUSAY_RIDGE[index - 1];
		const right = BUSAY_RIDGE[index];
		if (x <= right.x) {
			const along = (x - left.x) / (right.x - left.x);
			return left.y + (right.y - left.y) * along;
		}
	}
	return last.y;
}

/** True when a point of the city lies behind the hill, so the viewer can't see it. */
export function isBehindRidge(x: number, y: number): boolean {
	const ridge = ridgeYAt(x);
	return ridge !== null && y > ridge - 0.006;
}

/** The ridge line as an SVG path in a 100 x 100 box (stretched over the field). */
export function ridgeLinePath(): string {
	return BUSAY_RIDGE.map((point, index) => `${index === 0 ? 'M' : 'L'}${pct(point.x)} ${pct(point.y)}`).join(
		' '
	);
}

/** The hill itself: the ridge line closed along the bottom-left corner, filled with sky so it hides the city. */
export function ridgeShapePath(): string {
	return `${ridgeLinePath()} L0 100 Z`;
}

function pct(value: number): string {
	return (Math.round(value * 1000) / 10).toString();
}
