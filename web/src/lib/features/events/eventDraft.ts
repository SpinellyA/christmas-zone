import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { EventFormat } from './eventFormat.ts';
import type { EventRequest } from './eventRequest.ts';
import type { EventScoring } from './eventScoring.ts';
import { clockTimeOf, startOnPartyNight } from './eventTime.ts';
import type { EventType } from './eventType.ts';
import { defaultsFor, formFieldsFor } from './eventTypeDefaults.ts';
import type { EventTeam, PartyEvent } from './partyEvent.ts';

/** One team as the form edits it. */
export interface TeamDraft {
	name: string;
	memberSlugs: string[];
}

/** The Host's event form while it's being filled in: plain, editable values. */
export interface EventDraft {
	title: string;
	type: EventType;
	/** A clock time on the party night, "19:30" (past midnight means the next morning). */
	startClock: string;
	durationMinutes: number;
	where: string;
	hostSlug: string;
	agenda: string;
	rules: string[];
	format: EventFormat;
	teams: TeamDraft[];
	scoring: EventScoring;
	whatToBring: string;
}

/** A fresh form: a game at the party's start, with the type's defaults. */
export function emptyEventDraft(partyStartsAt: Instant, type: EventType = 'Game'): EventDraft {
	const defaults = defaultsFor(type);
	return {
		title: '',
		type,
		startClock: clockTimeOf(partyStartsAt),
		durationMinutes: defaults.durationMinutes,
		where: '',
		hostSlug: '',
		agenda: '',
		rules: [],
		format: defaults.format,
		teams: [],
		scoring: defaults.scoring,
		whatToBring: ''
	};
}

/** The form filled in from a saved event. */
export function draftOfEvent(event: PartyEvent): EventDraft {
	return {
		title: event.title,
		type: event.type,
		startClock: clockTimeOf(event.startsAt),
		durationMinutes: event.durationMinutes,
		where: event.where ?? '',
		hostSlug: event.hostSlug ?? '',
		agenda: event.agenda,
		rules: [...event.rules],
		format: event.format,
		teams: event.teams.map((team) => ({ name: team.name, memberSlugs: [...team.memberSlugs] })),
		scoring: event.scoring,
		whatToBring: event.whatToBring ?? ''
	};
}

/**
 * Switching the type resets what the new type decides for itself (format, scoring, length), so a toast never keeps a
 * game's teams. The title, time, place, host and agenda stay.
 */
export function withType(draft: EventDraft, type: EventType): EventDraft {
	const defaults = defaultsFor(type);
	return {
		...draft,
		type,
		durationMinutes: defaults.durationMinutes,
		format: defaults.format,
		scoring: defaults.scoring,
		teams: [],
		rules: formFieldsFor(type, defaults.format).rules ? draft.rules : []
	};
}

/**
 * What gets sent. Fields this type doesn't show are sent as the type's own values (no rules, no teams), so a hidden
 * field never smuggles old data in. Null when the start isn't a clock time yet.
 */
export function requestFromDraft(draft: EventDraft, partyStartsAt: Instant): EventRequest | null {
	const startsAt = startOnPartyNight(draft.startClock, partyStartsAt);
	if (startsAt === null) {
		return null;
	}
	const fields = formFieldsFor(draft.type, draft.format);
	const defaults = defaultsFor(draft.type);
	const teams: EventTeam[] = fields.teams
		? draft.teams.map((team) => ({ name: team.name.trim(), memberSlugs: [...team.memberSlugs] }))
		: [];
	return {
		title: draft.title.trim(),
		type: draft.type,
		startsAt,
		durationMinutes: draft.durationMinutes,
		where: optional(draft.where),
		hostSlug: optional(draft.hostSlug),
		agenda: draft.agenda.trim(),
		rules: fields.rules ? draft.rules.map((rule) => rule.trim()).filter((rule) => rule.length > 0) : [],
		format: fields.format ? draft.format : defaults.format,
		teams,
		scoring: fields.scoring ? draft.scoring : defaults.scoring,
		whatToBring: optional(draft.whatToBring)
	};
}

function optional(value: string): string | null {
	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : null;
}
