import type { PartyEvent } from '#lib/features/events/partyEvent.ts';
import type { PodiumPlace } from '#lib/features/leaderboard/gameResult.ts';

export { ordinalOf } from '#lib/features/events/ordinal.ts';

/** The parts of an event a podium depends on. */
export type PodiumEvent = Pick<PartyEvent, 'format' | 'teams'>;

/**
 * What the Host picked for one place in the podium recorder:
 * a team name (team games), or a person's slug plus a partner's slug (pair games), or one person.
 */
export interface PlacementChoice {
	readonly primary: string;
	readonly partner: string;
}

export const emptyChoice: PlacementChoice = { primary: '', partner: '' };

export type PodiumEntry = { ok: true; placements: PodiumPlace[] } | { ok: false; problem: string };

/** One place on the podium from the Host's picks, or null when something is still missing. */
export function placementFrom(
	event: PodiumEvent,
	place: number,
	choice: PlacementChoice
): PodiumPlace | null {
	if (!choice.primary) {
		return null;
	}
	if (event.format === 'Teams') {
		const team = event.teams.find((candidate) => candidate.name === choice.primary);
		return team ? { place, participantSlugs: team.memberSlugs, teamName: team.name } : null;
	}
	if (event.format === 'Pairs') {
		return choice.partner ? { place, participantSlugs: [choice.primary, choice.partner] } : null;
	}
	return { place, participantSlugs: [choice.primary] };
}

/** Turns the three picks (1st, 2nd, 3rd) into a podium, or says plainly what to fix (in the API's words). */
export function podiumFrom(event: PodiumEvent, choices: readonly PlacementChoice[]): PodiumEntry {
	const placements: PodiumPlace[] = [];
	for (const [index, choice] of choices.slice(0, 3).entries()) {
		const placement = placementFrom(event, index + 1, choice);
		if (!placement) {
			return { ok: false, problem: 'Fill in 1st, 2nd and 3rd before saving.' };
		}
		placements.push(placement);
	}
	if (placements.length < 3) {
		return { ok: false, problem: 'Fill in 1st, 2nd and 3rd before saving.' };
	}

	const everyone = placements.flatMap((placement) => placement.participantSlugs);
	if (new Set(everyone).size !== everyone.length) {
		return {
			ok: false,
			problem: 'Someone is on the podium twice. Pick different people for each place.'
		};
	}
	return { ok: true, placements };
}

/** The picks for a podium already recorded, so the recorder opens on what's saved. */
export function choicesFrom(event: PodiumEvent, placements: readonly PodiumPlace[]): PlacementChoice[] {
	return [1, 2, 3].map((place) => {
		const placement = placements.find((candidate) => candidate.place === place);
		if (!placement) {
			return emptyChoice;
		}
		if (event.format === 'Teams') {
			return { primary: placement.teamName ?? '', partner: '' };
		}
		return { primary: placement.participantSlugs[0] ?? '', partner: placement.participantSlugs[1] ?? '' };
	});
}
