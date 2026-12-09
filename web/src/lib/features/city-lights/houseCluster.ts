import type { LightTone } from './cityLight.ts';
import { between, seededRandom } from './seededRandom.ts';

/** One of the neighbours' lights around the TCZ House, in px from the house light's centre. */
export interface ClusterDot {
	readonly dx: number;
	readonly dy: number;
	readonly size: number;
	readonly tone: LightTone;
	/** Order of switching on when the doors open, from 0 (first). */
	readonly order: number;
	/** The few that stay on after the party, burning low with the house. */
	readonly staysLate: boolean;
}

const DOTS = 14;
/** Keeps the neighbours clear of the house light and its rings. */
const MIN_REACH = 16;
const MAX_REACH = 64;

/**
 * The houses around the TCZ House on the hill. They're dark while we wait and all switch on, one after another,
 * when the doors open: the house doesn't just brighten, its whole patch of Busay comes on.
 * They spread sideways and down the hill face, never up into the label's leader. Same dots every time.
 */
export function houseClusterDots(seed = 'tcz-house'): ClusterDot[] {
	const random = seededRandom(seed);
	return Array.from({ length: DOTS }, (_, index) => {
		const side = index % 2 === 0 ? 1 : -1;
		const reach = between(random, MIN_REACH, MAX_REACH);
		// From level with the house (along the crest) to steeply down the hill face.
		const angle = between(random, 0.05, 1.1);
		return {
			dx: Math.round(side * Math.cos(angle) * reach),
			dy: Math.round(Math.sin(angle) * reach * 0.6 + 4),
			size: Math.round(between(random, 2, 4) * 2) / 2,
			tone: random() < 0.6 ? 'sodium' : 'led',
			order: index,
			staysLate: index % 5 === 0
		};
	});
}
