import { EventSource } from '#lib/shared/events/eventSource.ts';
import type { Instant } from '#lib/shared/time/partyTime.ts';
import { systemTimeProvider, type TimeProvider } from '#lib/shared/time/timeProvider.ts';
import type { ClockPreset } from './clockPreset.ts';
import { findClockPreset } from './clockPresets.ts';
import type { PartyClock } from './partyClock.ts';

/**
 * A clock that can jump to a preset moment and keeps ticking from there,
 * so countdowns still move after you pick "Party is tomorrow".
 */
export class DemoPartyClock implements PartyClock {
	#shift = 0;
	#preset: ClockPreset = 'RealTime';
	#presetChanged = new EventSource();
	readonly timeProvider: TimeProvider;

	constructor(timeProvider: TimeProvider = systemTimeProvider) {
		this.timeProvider = timeProvider;
	}

	get now(): Instant {
		return this.timeProvider.now() + this.#shift;
	}

	get preset(): ClockPreset {
		return this.#preset;
	}

	usePreset(preset: ClockPreset): void {
		const option = findClockPreset(preset);
		this.#shift = option.fakeNow === null ? 0 : option.fakeNow - this.timeProvider.now();
		this.#preset = preset;
		this.#presetChanged.raise();
	}

	onPresetChanged(listener: () => void): () => void {
		return this.#presetChanged.listen(listener);
	}
}
