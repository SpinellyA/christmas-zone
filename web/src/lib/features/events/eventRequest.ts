import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { EventFormat } from './eventFormat.ts';
import type { EventScoring } from './eventScoring.ts';
import type { EventType } from './eventType.ts';
import type { EventTeam } from './partyEvent.ts';

/**
 * The Host's event form as it's sent: `POST /api/admin/events` and `PUT /api/admin/events/{slug}`.
 * An update replaces every field, so the form always sends all of them.
 */
export interface EventRequest {
	readonly title: string;
	readonly type: EventType;
	readonly startsAt: Instant;
	readonly durationMinutes: number;
	readonly where: string | null;
	readonly hostSlug: string | null;
	readonly agenda: string;
	readonly rules: readonly string[];
	readonly format: EventFormat;
	readonly teams: readonly EventTeam[];
	readonly scoring: EventScoring;
	readonly whatToBring: string | null;
}
