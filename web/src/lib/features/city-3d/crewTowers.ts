import { hashText } from '#lib/features/city-lights/seededRandom.ts';
import type { ParticipantStatus } from '#lib/features/participants/participant.ts';
import type { LngLat } from './cebuGeo.ts';
import { personColor } from './personColor.ts';

/** Who a tower belongs to: enough to place it and decide how it looks. `color` is their own glow, when set. */
export interface CrewTowerPerson {
	readonly slug: string;
	readonly status: ParticipantStatus;
	readonly color?: string | null;
	/** Lives at the TCZ House: no tower of their own, the House is their light. */
	readonly livesAtHouse?: boolean;
	/** Their public (already blurred) point, when the Host has placed them. */
	readonly location?: { readonly lat: number; readonly lng: number } | null;
}

/** A friend's tower on one of the automatic district lots: which lot, and how tall it is when finished. */
export interface CrewTowerSpot {
	readonly slug: string;
	readonly lot: number;
	readonly floors: number;
}

/**
 * Where a tower stands: at the friend's public (blurred) location once the Host has placed them, or on an
 * automatic district lot (crewQuarter.ts) until then.
 */
export type CrewTowerSite = { readonly kind: 'located'; readonly at: LngLat } | { readonly kind: 'lot'; readonly lot: number };

const MIN_FLOORS = 11;
const FLOOR_RANGE = 8;

function floorsOf(slug: string): number {
	return MIN_FLOORS + ((hashText(slug) >>> 8) % FLOOR_RANGE);
}

/**
 * Gives each unplaced friend a lot. The lot comes from their slug, so it's the same on every device and every day;
 * if two slugs want the same lot, the later one on the guest list takes the next free one. The guest list keeps
 * invite order and only grows at the end, so a new friend never moves anyone who was already there.
 */
export function placeCrewTowers(people: readonly CrewTowerPerson[], lotCount: number): CrewTowerSpot[] {
	const taken = new Set<number>();
	const spots: CrewTowerSpot[] = [];
	for (const person of people) {
		if (taken.size >= lotCount) {
			break;
		}
		let lot = hashText(person.slug) % lotCount;
		while (taken.has(lot)) {
			lot = (lot + 1) % lotCount;
		}
		taken.add(lot);
		spots.push({ slug: person.slug, lot, floors: floorsOf(person.slug) });
	}
	return spots;
}

/** How a tower looks: risen and glowing in their colour when its friend is in, a dim scaffold while only invited. */
export type CrewTowerLook = 'risen' | 'scaffold';

export interface CrewTowerStyle {
	readonly look: CrewTowerLook;
	/** How much of the tower stands: all of it once they're in, a few storeys of scaffold before. */
	readonly storeyShare: number;
	readonly windowsOn: boolean;
}

/** A scaffold stands this share of the finished tower. */
export const SCAFFOLD_SHARE = 0.35;

export function crewTowerStyle(status: ParticipantStatus): CrewTowerStyle {
	if (status === 'Joined') {
		return { look: 'risen', storeyShare: 1, windowsOn: true };
	}
	return { look: 'scaffold', storeyShare: SCAFFOLD_SHARE, windowsOn: false };
}

/** A friend's tower, ready to draw: where it stands, how tall it gets, how it looks and the colour it glows. */
export interface CrewTower {
	readonly slug: string;
	readonly site: CrewTowerSite;
	/**
	 * The tower's own number for the GPU (highlight, build order, window seed): its lot for a lot tower, or one past
	 * the lots for a placed one, so no two towers share it.
	 */
	readonly slot: number;
	readonly floors: number;
	readonly style: CrewTowerStyle;
	readonly isYours: boolean;
	/** Their glow colour, `#RRGGBB` (sodium until they pick one). */
	readonly color: string;
}

/** Whether this person has a tower of their own (House residents don't: the House is their light). */
export function hasOwnTower(person: CrewTowerPerson): boolean {
	return person.livesAtHouse !== true;
}

/**
 * Every friend with a tower of their own, in guest-list order: at their public location when placed, otherwise on an
 * automatic district lot; styled by whether they're in, in their colour. House residents are left out (see
 * `houseResidentsOf`); invited people follow the same rules, as scaffolds.
 */
export function crewTowersFor(
	people: readonly CrewTowerPerson[],
	viewerSlug: string | null,
	lotCount: number
): CrewTower[] {
	const withTowers = people.filter(hasOwnTower);
	const unplaced = withTowers.filter((person) => !person.location);
	const lots = new Map(placeCrewTowers(unplaced, lotCount).map((spot) => [spot.slug, spot.lot]));
	const towers: CrewTower[] = [];
	withTowers.forEach((person, index) => {
		const lot = lots.get(person.slug);
		const site: CrewTowerSite | null = person.location
			? { kind: 'located', at: { lng: person.location.lng, lat: person.location.lat } }
			: lot !== undefined
				? { kind: 'lot', lot }
				: null;
		if (!site) {
			return;
		}
		towers.push({
			slug: person.slug,
			site,
			slot: site.kind === 'lot' ? site.lot : lotCount + index,
			floors: floorsOf(person.slug),
			isYours: person.slug === viewerSlug,
			color: personColor(person),
			style: crewTowerStyle(person.status)
		});
	});
	return towers;
}

/** The people who live at the TCZ House, in guest-list order: their colours gather at the House. */
export function houseResidentsOf<T extends CrewTowerPerson>(people: readonly T[]): T[] {
	return people.filter((person) => person.livesAtHouse === true);
}
