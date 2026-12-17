/** Roughly what an idea is. The names match the API's `ActivityKind`. */
export type ActivityKind = 'Game' | 'Event' | 'Other';

/** Something a friend would like to do at the party. The Host picks from these for the program. */
export interface ActivityIdea {
	readonly id: string;
	readonly title: string;
	readonly kind: ActivityKind;
	/** How it works or what it needs; can be empty. */
	readonly details: string;
	/** Null when they chose to stay anonymous (to everyone, the Host too). */
	readonly suggestedBySlug: string | null;
	readonly hearts: number;
	/** Your heart is on it. */
	readonly isHearted: boolean;
	/** You suggested it. */
	readonly isMine: boolean;
}

export interface NewActivityIdea {
	readonly title: string;
	readonly kind: ActivityKind;
	readonly details: string;
	readonly isAnonymous: boolean;
}

export const activityKinds: readonly { value: ActivityKind; label: string }[] = [
	{ value: 'Game', label: 'Game' },
	{ value: 'Event', label: 'Event' },
	{ value: 'Other', label: 'Something else' }
];

export function activityKindLabel(kind: ActivityKind): string {
	return activityKinds.find((option) => option.value === kind)?.label ?? kind;
}

/** Whoever suggested it can take it back, and the Host can remove any. */
export function canRemoveIdea(idea: ActivityIdea, isHost: boolean): boolean {
	return isHost || idea.isMine;
}
