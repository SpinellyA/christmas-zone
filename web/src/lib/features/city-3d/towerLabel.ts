import type { Participant } from '#lib/features/participants/participant.ts';

/** What the label on a friend's tower says, and where tapping the tower goes. */
export interface TowerLabel {
	readonly title: string;
	readonly detail: string;
	readonly photoUrl: string | null;
	/** Their player card, or null while they're only invited (there's no card to open yet). */
	readonly href: string | null;
	readonly isYours: boolean;
	readonly isIn: boolean;
}

export function towerLabelFor(person: Participant, viewerSlug: string | null): TowerLabel {
	const isYours = person.slug === viewerSlug;
	const isIn = person.status === 'Joined';
	return {
		title: person.tag,
		detail: isIn ? (isYours ? `${person.fullName} (you)` : person.fullName) : 'Invited, not in yet',
		photoUrl: person.photoUrl,
		href: isIn ? `/participants/${person.slug}` : null,
		isYours,
		isIn
	};
}
