import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { ClockPreset } from './clockPreset.ts';

/** The app's only source of "now". Pages never read the system clock directly. */
export interface PartyClock {
	readonly now: Instant;
	readonly preset: ClockPreset;
	usePreset(preset: ClockPreset): void;
	/** Called after every preset change. Returns a function that stops listening. */
	onPresetChanged(listener: () => void): () => void;
}
