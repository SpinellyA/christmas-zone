import type { Participant } from './participant.ts';

/** The guest list as a lookup by slug, for pages that turn slugs (results, pairings, authors) back into people. */
export function peopleBySlug(people: readonly Participant[]): ReadonlyMap<string, Participant> {
	return new Map(people.map((person) => [person.slug, person]));
}
