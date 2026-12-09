import type { PodiumPlace } from '#lib/features/leaderboard/gameResult.ts';
import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { EventFormat } from './eventFormat.ts';
import type { EventScoring } from './eventScoring.ts';
import type { EventType } from './eventType.ts';
import type { EventTeam } from './partyEvent.ts';

/**
 * An event as the mock "database" keeps it, like the API's table: the start as minutes after the party starts,
 * a recorded podium, and a bracket as its seeded entrants plus the winners by match id.
 */
export interface EventRecord {
	readonly slug: string;
	readonly title: string;
	readonly type: EventType;
	readonly startOffsetMinutes: number;
	readonly durationMinutes: number;
	readonly where: string | null;
	readonly hostSlug: string | null;
	readonly agenda: string;
	readonly rules: readonly string[];
	readonly format: EventFormat;
	readonly teams: readonly EventTeam[];
	readonly scoring: EventScoring;
	readonly whatToBring: string | null;
	readonly sortOrder: number;
	readonly results: { readonly recordedAt: Instant; readonly placements: readonly PodiumPlace[] } | null;
	readonly bracket: { readonly seeded: readonly string[]; readonly winners: Readonly<Record<string, string>> } | null;
}
