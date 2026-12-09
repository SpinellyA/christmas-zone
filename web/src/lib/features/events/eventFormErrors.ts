import { ApiProblem, problemMessageOf } from '#lib/shared/http/apiProblem.ts';

/** The fields of the Host's event form a message can belong to; `general` is the rest. */
export type EventFormField =
	| 'title'
	| 'type'
	| 'start'
	| 'duration'
	| 'where'
	| 'host'
	| 'agenda'
	| 'rules'
	| 'format'
	| 'teams'
	| 'scoring'
	| 'whatToBring'
	| 'general';

export type EventFormErrors = Partial<Record<EventFormField, string>>;

/** The API's field names (FluentValidation's, lower-cased first letter) and the form field each one is. */
const FIELD_BY_API_NAME: Readonly<Record<string, EventFormField>> = {
	title: 'title',
	type: 'type',
	startsAt: 'start',
	durationMinutes: 'duration',
	where: 'where',
	hostSlug: 'host',
	agenda: 'agenda',
	rules: 'rules',
	format: 'format',
	teams: 'teams',
	scoring: 'scoring',
	whatToBring: 'whatToBring'
};

/**
 * The checks against the party and the guest list come back as general errors (`EventRules.cs`). Their words say
 * which field they're about, so they're put back next to it.
 */
const FIELD_BY_MESSAGE_START: readonly (readonly [string, EventFormField])[] = [
	['Events have to start during the party', 'start'],
	['Teams are only for the Teams format', 'teams'],
	['Give every team a different name', 'teams'],
	['Someone is on two teams', 'teams'],
	['Everyone on a team has to have joined', 'teams'],
	['The host has to be someone who has joined', 'host']
];

/** "rules[2]" and "teams[0].name" belong to their list. */
function fieldOfApiName(name: string): EventFormField | null {
	const root = name.split(/[[.]/)[0];
	return FIELD_BY_API_NAME[root] ?? null;
}

/** Puts each of the API's messages next to the field it's about; anything else is `general`. */
export function eventFormErrorsFrom(error: unknown): EventFormErrors {
	if (!(error instanceof ApiProblem)) {
		return { general: problemMessageOf(error) };
	}
	const errors: EventFormErrors = {};
	const put = (field: EventFormField, message: string) => {
		errors[field] ??= message;
	};
	for (const [name, messages] of Object.entries(error.fieldErrors)) {
		for (const message of messages) {
			const field =
				fieldOfApiName(name) ??
				FIELD_BY_MESSAGE_START.find(([start]) => message.startsWith(start))?.[1] ??
				'general';
			put(field, message);
		}
	}
	return Object.keys(errors).length > 0 ? errors : { general: problemMessageOf(error) };
}

/** The checks that can run before anything is sent. */
export function checkEventDraft(draft: {
	title: string;
	startClock: string;
	durationMinutes: number;
}): EventFormErrors {
	const errors: EventFormErrors = {};
	if (!draft.title.trim()) {
		errors.title = 'Give the event a title.';
	}
	if (!/^\d{1,2}:\d{2}$/.test(draft.startClock.trim())) {
		errors.start = 'Pick when it starts.';
	}
	if (!Number.isInteger(draft.durationMinutes) || draft.durationMinutes < 1 || draft.durationMinutes > 720) {
		errors.duration = 'An event lasts between 1 and 720 minutes.';
	}
	return errors;
}
