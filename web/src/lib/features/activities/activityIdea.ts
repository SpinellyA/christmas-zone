/** Roughly what an idea is. The names match the API's `ActivityKind`. */
export type ActivityKind = 'Game' | 'Event' | 'Other';

/** Something a friend would like to do at the party. The Host picks from these for the program. */
export interface ActivityIdea {
	readonly id: string;
	readonly title: string;
	readonly kind: ActivityKind;
	/** How it works or what it needs; can be empty. */
	readonly details: string;
	readonly suggestedBySlug: string;
	readonly voterSlugs: readonly string[];
}

export interface NewActivityIdea {
	readonly title: string;
	readonly kind: ActivityKind;
	readonly details: string;
}

export const activityKinds: readonly { value: ActivityKind; label: string }[] = [
	{ value: 'Game', label: 'Game' },
	{ value: 'Event', label: 'Event' },
	{ value: 'Other', label: 'Something else' }
];

export function activityKindLabel(kind: ActivityKind): string {
	return activityKinds.find((option) => option.value === kind)?.label ?? kind;
}

export function hasHearted(idea: ActivityIdea, viewerSlug: string | null): boolean {
	return viewerSlug !== null && idea.voterSlugs.includes(viewerSlug);
}

/** Whoever suggested it can take it back, and the Host can remove any. */
export function canRemoveIdea(idea: ActivityIdea, viewerSlug: string | null, isHost: boolean): boolean {
	return isHost || idea.suggestedBySlug === viewerSlug;
}
