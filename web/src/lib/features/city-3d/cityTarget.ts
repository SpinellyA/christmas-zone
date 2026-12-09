/**
 * What a tap in the city can land on: a friend's light (their tower, pin or crew-list row) or the TCZ House.
 * Pointer picking speaks in keys (a slug, or `HOUSE_KEY`), so the House can sit beside the friends.
 */
export type CityTarget = { readonly kind: 'person'; readonly slug: string } | { readonly kind: 'house' };

/** The House's key. Slugs are made from tags and never hold an `@`. */
export const HOUSE_KEY = '@house';

export function targetKey(target: CityTarget): string {
	return target.kind === 'house' ? HOUSE_KEY : target.slug;
}

export function sameTarget(a: CityTarget | null, b: CityTarget | null): boolean {
	return a !== null && b !== null && targetKey(a) === targetKey(b);
}

/**
 * Where a tap should fly: the House for the House itself and for anyone who lives there (their light is the
 * House), the person for anyone else on the list, nothing for an unknown key.
 */
export function focusTargetFor(
	key: string | null,
	people: readonly { readonly slug: string; readonly livesAtHouse: boolean }[]
): CityTarget | null {
	if (key === null) {
		return null;
	}
	if (key === HOUSE_KEY) {
		return { kind: 'house' };
	}
	const person = people.find((candidate) => candidate.slug === key);
	if (!person) {
		return null;
	}
	return person.livesAtHouse ? { kind: 'house' } : { kind: 'person', slug: person.slug };
}
