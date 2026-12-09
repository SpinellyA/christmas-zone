import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { PartyEvent } from './partyEvent.ts';

/** Where an event is, at one moment: over, on now, the next to start, or later. */
export type EventState = 'Done' | 'Now' | 'Next' | 'Later';

/** What's on now and what starts next, at one moment. */
export interface ProgramSnapshot {
	readonly at: Instant;
	readonly current: PartyEvent | null;
	readonly next: PartyEvent | null;
}

/** The running order: by start time, then the Host's order for events at the same minute. */
export function inRunningOrder(events: readonly PartyEvent[]): PartyEvent[] {
	return [...events].sort((a, b) => a.startsAt - b.startsAt || a.sortOrder - b.sortOrder);
}

/**
 * "Now" is the latest-starting event that is still running (started, not yet over), while the party is on.
 * "Next" is the first event that hasn't started yet.
 */
export function programSnapshot(
	events: readonly PartyEvent[],
	now: Instant,
	partyEndsAt: Instant
): ProgramSnapshot {
	const ordered = inRunningOrder(events);
	const running = ordered.filter((event) => event.startsAt <= now && now < event.endsAt);
	const current = now < partyEndsAt ? (running.at(-1) ?? null) : null;
	const next = ordered.find((event) => event.startsAt > now) ?? null;
	return { at: now, current, next };
}

export function eventStateOf(event: PartyEvent, snapshot: ProgramSnapshot): EventState {
	if (event.slug === snapshot.current?.slug) {
		return 'Now';
	}
	if (event.slug === snapshot.next?.slug) {
		return 'Next';
	}
	return event.startsAt <= snapshot.at ? 'Done' : 'Later';
}

/** How many events are already over, so the running order can offer a jump past them to "now". */
export function countDone(events: readonly PartyEvent[], snapshot: ProgramSnapshot): number {
	return events.filter((event) => eventStateOf(event, snapshot) === 'Done').length;
}
