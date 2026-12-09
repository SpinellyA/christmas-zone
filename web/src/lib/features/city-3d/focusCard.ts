import { ordinalOf } from '#lib/features/admin/resultEntry.ts';
import type { LeaderboardEntry } from '#lib/features/leaderboard/leaderboardEntry.ts';
import type { Participant } from '#lib/features/participants/participant.ts';
import type { CityTarget } from './cityTarget.ts';

/** One person on a fly-in card: the friend it's about, or one of the House's residents. */
export interface FocusCardPerson {
	readonly person: Participant;
	readonly isYours: boolean;
	readonly isIn: boolean;
	/** Their player card; null while they're only invited (there's no card yet). */
	readonly href: string | null;
	/** "12 points · 3rd", or null when the leaderboard isn't readable here. */
	readonly standing: string | null;
}

/** What the card at the side says when the camera flies in. */
export type FocusCard =
	| (FocusCardPerson & {
			readonly kind: 'person';
			/** "around Banilad", or "somewhere in the city" before the Host places them. */
			readonly placeLine: string;
	  })
	| {
			readonly kind: 'house';
			/** The House's own line ("Busay, doors 7:00 PM"). */
			readonly detail: string;
			readonly residents: readonly FocusCardPerson[];
	  };

function standingOf(slug: string, leaderboard: readonly LeaderboardEntry[] | null): string | null {
	if (!leaderboard) {
		return null;
	}
	const entry = leaderboard.find((candidate) => candidate.participant.slug === slug);
	if (!entry || entry.points === 0) {
		return 'No points yet';
	}
	return `${entry.points} ${entry.points === 1 ? 'point' : 'points'} · ${ordinalOf(entry.rank)}`;
}

function cardPerson(
	person: Participant,
	viewerSlug: string | null,
	leaderboard: readonly LeaderboardEntry[] | null
): FocusCardPerson {
	const isIn = person.status === 'Joined';
	return {
		person,
		isYours: person.slug === viewerSlug,
		isIn,
		href: isIn ? `/participants/${person.slug}` : null,
		standing: isIn ? standingOf(person.slug, leaderboard) : null
	};
}

/** Where a friend is, in the card's words. */
export function placeLineOf(person: Pick<Participant, 'livesAtHouse' | 'location'>): string {
	if (person.livesAtHouse) {
		return 'at the TCZ House';
	}
	return person.location ? `around ${person.location.area}` : 'somewhere in the city';
}

/**
 * The card for a fly-in. A friend's card: their tag, name, where they are (blurred, never exact) and how they're
 * doing. The House's card: its line and everyone who lives there.
 */
export function focusCardFor(
	target: CityTarget,
	people: readonly Participant[],
	viewerSlug: string | null,
	leaderboard: readonly LeaderboardEntry[] | null,
	houseDetail: string
): FocusCard | null {
	if (target.kind === 'house') {
		return {
			kind: 'house',
			detail: houseDetail,
			residents: people
				.filter((person) => person.livesAtHouse)
				.map((person) => cardPerson(person, viewerSlug, leaderboard))
		};
	}
	const person = people.find((candidate) => candidate.slug === target.slug);
	if (!person) {
		return null;
	}
	return { kind: 'person', ...cardPerson(person, viewerSlug, leaderboard), placeLine: placeLineOf(person) };
}
