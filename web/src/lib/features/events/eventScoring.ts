/** How an event awards points. The names match the API's `EventScoring`. */
export type EventScoring = 'None' | 'Podium' | 'Tournament';

export const eventScorings: readonly { value: EventScoring; label: string }[] = [
	{ value: 'None', label: 'No points' },
	{ value: 'Podium', label: 'Podium 5 / 3 / 1' },
	{ value: 'Tournament', label: 'Tournament bracket' }
];

export function eventScoringLabel(scoring: EventScoring): string {
	return eventScorings.find((option) => option.value === scoring)?.label ?? scoring;
}

/** True when an event puts points on the leaderboard. */
export function awardsPoints(scoring: EventScoring): boolean {
	return scoring !== 'None';
}
