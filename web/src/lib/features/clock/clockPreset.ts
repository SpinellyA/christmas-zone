import type { Instant } from '#lib/shared/time/partyTime.ts';

export type ClockPreset = 'RealTime' | 'PartyTomorrow' | 'MidParty' | 'AfterParty';

export interface ClockPresetOption {
	readonly preset: ClockPreset;
	readonly label: string;
	readonly description: string;
	/** The moment the preset jumps to, or null for the real time. */
	readonly fakeNow: Instant | null;
}
