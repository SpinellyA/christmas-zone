export const SCORING_SUMMARY =
	'1st = 5 pts, 2nd = 3, 3rd = 1. Team wins give every member the points.';

export function pointsFor(place: number): number {
	switch (place) {
		case 1:
			return 5;
		case 2:
			return 3;
		case 3:
			return 1;
		default:
			return 0;
	}
}
