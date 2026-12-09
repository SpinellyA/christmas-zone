import type { Participant } from '#lib/features/participants/participant.ts';
import type { PodiumPlace } from './gameResult.ts';
import type { LeaderboardEntry } from './leaderboardEntry.ts';
import { pointsFor } from './scoringRule.ts';

/** Which step of the podium: the tall middle one, the left one or the right one. */
export type PodiumSlot = 'top' | 'second' | 'third';

export type Medal = 'gold' | 'silver' | 'bronze';

/** One step of a podium, ready to draw. */
export interface PodiumStep {
	readonly key: string;
	/** Step height follows the position in the top three... */
	readonly slot: PodiumSlot;
	/** ...but the medal colour follows the rank, so a tie for 2nd gives two silvers. */
	readonly medal: Medal;
	readonly rank: number;
	readonly people: readonly Participant[];
	/** "Sam", "Team Icicle" or "Bea & Toni". */
	readonly name: string;
	readonly pointsLabel: string;
	/** The player card, when the step is one person. */
	readonly href: string | null;
	readonly isYours: boolean;
}

/** "9 pts", "1 pt", or with `signed` "+5 pts" for what a place earned. */
export function pointsText(points: number, signed = false): string {
	return `${signed ? '+' : ''}${points} ${points === 1 ? 'pt' : 'pts'}`;
}

/** Podiums are drawn 2nd, 1st, 3rd from left to right. */
const VISUAL_ORDER = [2, 1, 3] as const;

export function medalFor(rank: number): Medal {
	if (rank === 1) {
		return 'gold';
	}
	return rank === 2 ? 'silver' : 'bronze';
}

export function slotFor(position: number): PodiumSlot {
	if (position === 1) {
		return 'top';
	}
	return position === 2 ? 'second' : 'third';
}

/** The leaderboard's top three, in drawing order. */
export function leaderboardPodium(
	entries: readonly LeaderboardEntry[],
	viewerSlug: string | null
): PodiumStep[] {
	return VISUAL_ORDER.filter((position) => position <= entries.length).map((position) => {
		const entry = entries[position - 1];
		return {
			key: entry.participant.slug,
			slot: slotFor(position),
			medal: medalFor(entry.rank),
			rank: entry.rank,
			people: [entry.participant],
			name: entry.participant.tag,
			pointsLabel: pointsText(entry.points),
			href: `/participants/${entry.participant.slug}`,
			isYours: entry.participant.slug === viewerSlug
		};
	});
}

/** "Team Icicle" for teams, "Bea & Toni" for pairs, "Sam" for one person. */
export function placementName(
	placement: PodiumPlace,
	people: ReadonlyMap<string, Participant>
): string {
	if (placement.teamName) {
		return placement.teamName;
	}
	return placement.participantSlugs.map((slug) => people.get(slug)?.tag ?? slug).join(' & ');
}

/** A game's podium, in drawing order. Team games show every member. */
export function gamePodium(
	placements: readonly PodiumPlace[],
	people: ReadonlyMap<string, Participant>,
	viewerSlug: string | null
): PodiumStep[] {
	return VISUAL_ORDER.flatMap((position) => {
		const placement = placements.find((candidate) => candidate.place === position);
		if (!placement) {
			return [];
		}
		const members = placement.participantSlugs
			.map((slug) => people.get(slug))
			.filter((person): person is Participant => person !== undefined);
		const step: PodiumStep = {
			key: `place-${placement.place}`,
			slot: slotFor(position),
			medal: medalFor(placement.place),
			rank: placement.place,
			people: members,
			name: placementName(placement, people),
			pointsLabel: pointsText(pointsFor(placement.place), true),
			href: members.length === 1 ? `/participants/${members[0].slug}` : null,
			isYours: viewerSlug !== null && placement.participantSlugs.includes(viewerSlug)
		};
		return [step];
	});
}
