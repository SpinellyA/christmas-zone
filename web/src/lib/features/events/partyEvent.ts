import type { PodiumPlace } from '#lib/features/leaderboard/gameResult.ts';
import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { Bracket } from './bracket.ts';
import type { EventFormat } from './eventFormat.ts';
import type { EventScoring } from './eventScoring.ts';
import type { EventType } from './eventType.ts';

export interface EventTeam {
	readonly name: string;
	readonly memberSlugs: readonly string[];
}

/** A recorded podium and when the server saved it. */
export interface EventResults {
	readonly recordedAt: Instant;
	readonly placements: readonly PodiumPlace[];
}

/**
 * One block of the night: a meal, a game, a tournament, the gift exchange, a toast, or free time.
 * Stored as minutes after the party starts, so it moves with the party; `startsAt`/`endsAt` are the real times.
 */
export interface PartyEvent {
	readonly slug: string;
	readonly title: string;
	readonly type: EventType;
	readonly startsAt: Instant;
	readonly endsAt: Instant;
	readonly startOffsetMinutes: number;
	readonly durationMinutes: number;
	readonly where: string | null;
	/** Who hosts or MCs it; null when nobody is named. */
	readonly hostSlug: string | null;
	readonly agenda: string;
	readonly rules: readonly string[];
	readonly format: EventFormat;
	readonly teams: readonly EventTeam[];
	readonly scoring: EventScoring;
	readonly whatToBring: string | null;
	/** Only breaks ties between events that start at the same minute. */
	readonly sortOrder: number;
	/** Null until a podium is recorded (and always null for signed-out visitors). */
	readonly results: EventResults | null;
	/** Tournaments only, once the Host has picked the entrants. */
	readonly bracket: Bracket | null;
}
