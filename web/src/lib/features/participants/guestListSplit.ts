import { hasJoined, type Participant } from './participant.ts';

/** The guest list in its two parts, each keeping invite order. */
export interface GuestListSplit {
	/** Officially in: shown normally. */
	readonly joined: readonly Participant[];
	/** Invited but not in yet: shown greyed out, after everyone who's in. */
	readonly invited: readonly Participant[];
}

export function splitGuestList(people: readonly Participant[]): GuestListSplit {
	return {
		joined: people.filter(hasJoined),
		invited: people.filter((person) => !hasJoined(person))
	};
}
