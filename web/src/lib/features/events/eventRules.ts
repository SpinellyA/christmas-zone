import type { PodiumPlace } from '#lib/features/leaderboard/gameResult.ts';
import type { EventRequest } from './eventRequest.ts';
import { startsWithinParty } from './eventTime.ts';
import { ordinalOf } from './ordinal.ts';
import type { PartyEvent } from './partyEvent.ts';

/**
 * The API's checks on the Host's event form and podiums (`EventValidator.cs`, `EventRules.cs`, the results endpoint),
 * in the same words, so the mock data refuses the same things. Each problem says which API field it'd be filed under.
 */
export interface RuleProblem {
	readonly field: string;
	readonly message: string;
}

export const STARTS_OUTSIDE_PARTY = 'Events have to start during the party, between its start and its end.';
export const TEAMS_ONLY_FOR_TEAMS = 'Teams are only for the Teams format.';
export const TEAM_NAMES_REPEAT = 'Give every team a different name.';
export const SOMEONE_ON_TWO_TEAMS =
	'Someone is on two teams (or twice on one). Each person goes on one team.';
export const TEAM_MEMBER_NOT_JOINED = 'Everyone on a team has to have joined the party.';
export const HOST_NOT_JOINED = 'The host has to be someone who has joined the party.';
export const TOURNAMENT_IS_SOLO =
	'A tournament bracket is one person against another, so its format has to be Solo.';
export const HAS_RESULTS =
	'This event has a result. Clear its result first (DELETE .../results), then turn its scoring off.';

export const FILL_IN_PODIUM = 'Fill in 1st, 2nd and 3rd before saving.';
export const NO_POINTS_HERE = "This event doesn't award points, so there's no result to record.";
export const PODIUM_NOT_JOINED = "Someone on the podium isn't on the guest list, or hasn't joined yet.";
export const PODIUM_TWICE = 'Someone is on the podium twice. Pick different people for each place.';
export const PODIUM_FROM_BRACKET = "A tournament's podium comes from its bracket. Record the matches instead.";

const general = (message: string): RuleProblem => ({ field: 'generalErrors', message });

/** What's wrong with an event form, given the party's length and who has joined; empty when it's fine. */
export function eventProblems(
	request: EventRequest,
	offsetMinutes: number,
	partyLengthMinutes: number,
	joinedSlugs: ReadonlySet<string>
): RuleProblem[] {
	const problems: RuleProblem[] = [];
	if (!request.title.trim()) {
		problems.push({ field: 'title', message: 'Give the event a title.' });
	} else if (request.title.trim().length > 80) {
		problems.push({ field: 'title', message: 'Keep the title under 80 characters.' });
	}
	if (request.durationMinutes < 1 || request.durationMinutes > 720) {
		problems.push({ field: 'durationMinutes', message: 'An event lasts between 1 and 720 minutes.' });
	}
	if ((request.where ?? '').length > 80) {
		problems.push({ field: 'where', message: 'Keep "where" under 80 characters.' });
	}
	if (request.agenda.length > 2000) {
		problems.push({ field: 'agenda', message: 'Keep the agenda under 2,000 characters.' });
	}
	if ((request.whatToBring ?? '').length > 200) {
		problems.push({ field: 'whatToBring', message: 'Keep "what to bring" under 200 characters.' });
	}
	if (request.rules.length > 20) {
		problems.push({ field: 'rules', message: 'Up to 20 rules.' });
	}
	if (request.rules.some((rule) => rule.length > 200)) {
		problems.push({ field: 'rules', message: 'Keep each rule under 200 characters.' });
	}

	if (!startsWithinParty(offsetMinutes, partyLengthMinutes)) {
		problems.push(general(STARTS_OUTSIDE_PARTY));
	}
	if (request.teams.length > 0 && request.format !== 'Teams') {
		problems.push(general(TEAMS_ONLY_FOR_TEAMS));
	}
	const names = request.teams.map((team) => team.name.toLowerCase());
	if (new Set(names).size !== names.length) {
		problems.push(general(TEAM_NAMES_REPEAT));
	}
	const members = request.teams.flatMap((team) => team.memberSlugs);
	if (new Set(members).size !== members.length) {
		problems.push(general(SOMEONE_ON_TWO_TEAMS));
	}
	if (!members.every((slug) => joinedSlugs.has(slug))) {
		problems.push(general(TEAM_MEMBER_NOT_JOINED));
	}
	if (request.hostSlug && !joinedSlugs.has(request.hostSlug)) {
		problems.push(general(HOST_NOT_JOINED));
	}
	if (request.scoring === 'Tournament' && request.format !== 'Solo') {
		problems.push(general(TOURNAMENT_IS_SOLO));
	}
	return problems;
}

/** What's wrong with a podium for this event; null when it's fine. The status is the API's (400, or 409). */
export function podiumProblem(
	event: PartyEvent,
	placements: readonly PodiumPlace[],
	joinedSlugs: ReadonlySet<string>
): { status: number; message: string } | null {
	if (event.scoring === 'Tournament') {
		return { status: 409, message: PODIUM_FROM_BRACKET };
	}
	if (event.scoring === 'None') {
		return { status: 400, message: NO_POINTS_HERE };
	}
	const places = [1, 2, 3].map((place) => placements.find((candidate) => candidate.place === place));
	if (places.some((placement) => !placement || placement.participantSlugs.length === 0)) {
		return { status: 400, message: FILL_IN_PODIUM };
	}
	const everyone = places.flatMap((placement) => placement!.participantSlugs);
	if (!everyone.every((slug) => joinedSlugs.has(slug))) {
		return { status: 400, message: PODIUM_NOT_JOINED };
	}
	if (new Set(everyone).size !== everyone.length) {
		return { status: 400, message: PODIUM_TWICE };
	}
	for (const placement of places as PodiumPlace[]) {
		const ordinal = ordinalOf(placement.place);
		if (event.format === 'Solo' && placement.participantSlugs.length !== 1) {
			return { status: 400, message: `${ordinal} place takes one person.` };
		}
		if (event.format === 'Pairs' && placement.participantSlugs.length !== 2) {
			return { status: 400, message: `${ordinal} place needs both partners.` };
		}
		if (event.format === 'Teams') {
			const team = event.teams.find((candidate) => candidate.name === placement.teamName);
			if (!team) {
				return { status: 400, message: `${ordinal} place has to be one of this event's teams.` };
			}
			const listed = new Set(placement.participantSlugs);
			if (team.memberSlugs.length !== listed.size || !team.memberSlugs.every((slug) => listed.has(slug))) {
				return { status: 400, message: `${ordinal} place should list everyone on ${team.name}.` };
			}
		}
	}
	return null;
}
