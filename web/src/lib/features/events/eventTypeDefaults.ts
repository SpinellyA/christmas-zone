import type { EventFormat } from './eventFormat.ts';
import type { EventScoring } from './eventScoring.ts';
import type { EventType } from './eventType.ts';

export interface EventTypeDefaults {
	readonly format: EventFormat;
	readonly scoring: EventScoring;
	readonly durationMinutes: number;
}

/** What the API fills in for a type when the form leaves it out (`EventTypeDefaults.cs`). */
export function defaultsFor(type: EventType): EventTypeDefaults {
	switch (type) {
		case 'Meal':
			return { format: 'Everyone', scoring: 'None', durationMinutes: 60 };
		case 'Game':
			return { format: 'Solo', scoring: 'Podium', durationMinutes: 30 };
		case 'Tournament':
			return { format: 'Solo', scoring: 'Tournament', durationMinutes: 60 };
		case 'GiftExchange':
			return { format: 'Everyone', scoring: 'None', durationMinutes: 45 };
		case 'Toast':
			return { format: 'Everyone', scoring: 'None', durationMinutes: 15 };
		case 'FreeTime':
			return { format: 'Everyone', scoring: 'None', durationMinutes: 30 };
	}
}

/** The parts of the event form that only some types use. Title, start, length, where, host, agenda and "bring" are always there. */
export interface EventFormFields {
	readonly rules: boolean;
	/** Solo, pairs, teams or everyone: only games choose; a tournament is always one-on-one. */
	readonly format: boolean;
	readonly teams: boolean;
	/** Points or not: only games choose; a tournament always scores through its bracket. */
	readonly scoring: boolean;
}

/** Which optional fields the Host's form shows for this type (and, for teams, this format). */
export function formFieldsFor(type: EventType, format: EventFormat): EventFormFields {
	const isGame = type === 'Game';
	return {
		rules: isGame || type === 'Tournament' || type === 'GiftExchange',
		format: isGame,
		teams: isGame && format === 'Teams',
		scoring: isGame
	};
}

/** The scoring choices a game offers. */
export const gameScorings: readonly EventScoring[] = ['Podium', 'None'];
