/**
 * A friend's own glow colour, for their tower and their pin. The guest list is getting a `color` per person
 * (`#RRGGBB`); until a person has one (or if it isn't a usable colour), they glow sodium.
 */
export const DEFAULT_PERSON_COLOR = '#FFB347';

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

/** Their colour as `#RRGGBB`, or sodium. Takes anything person-shaped, with or without a `color` yet. */
export function personColor(person: object): string {
	const color: unknown = 'color' in person ? person.color : undefined;
	return typeof color === 'string' && HEX_COLOR.test(color) ? color.toUpperCase() : DEFAULT_PERSON_COLOR;
}
