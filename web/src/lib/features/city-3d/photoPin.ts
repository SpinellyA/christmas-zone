import { CREW_PHOTO_SPOTS, type PhotoPoint } from './crewQuarter.ts';
import type { CrewTower } from './crewTowers.ts';
import { photoSpotOf } from './photoProjection.ts';

/** A friend's pin on the photo: where it sits, their colour, and whether they're in. */
export interface PhotoPin {
	readonly slug: string;
	readonly spot: PhotoPoint;
	readonly color: string;
	readonly isIn: boolean;
}

/**
 * A tower's pin on the photo: over their area for a placed friend (the calibrated projection), or on their district
 * lot's picked spot until they're placed. House residents have no pin: they're at the House's.
 */
export function photoPinFor(tower: CrewTower): PhotoPin {
	return {
		slug: tower.slug,
		spot: tower.site.kind === 'located' ? photoSpotOf(tower.site.at) : CREW_PHOTO_SPOTS[tower.site.lot],
		color: tower.color,
		isIn: tower.style.look === 'risen'
	};
}
