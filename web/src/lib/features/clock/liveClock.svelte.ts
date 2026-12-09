import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { ClockPreset } from './clockPreset.ts';
import type { PartyClock } from './partyClock.ts';

/**
 * The party clock as reactive Svelte state. Components read `liveClock.now` and redraw
 * once a second, and straight away when the demo menu jumps to a preset.
 */
export class LiveClock {
	now: Instant = $state(0);
	preset: ClockPreset = $state('RealTime');
	#timer: ReturnType<typeof setInterval> | undefined;
	readonly clock: PartyClock;

	constructor(clock: PartyClock) {
		this.clock = clock;
		this.now = clock.now;
		this.preset = clock.preset;
		clock.onPresetChanged(() => this.#sync());
	}

	/** Starts the once-a-second tick. Safe to call more than once; only runs in the browser. */
	start(): void {
		if (this.#timer !== undefined || typeof window === 'undefined') {
			return;
		}
		this.#sync();
		this.#timer = setInterval(() => this.#sync(), 1000);
	}

	usePreset(preset: ClockPreset): void {
		this.clock.usePreset(preset);
	}

	#sync(): void {
		this.now = this.clock.now;
		this.preset = this.clock.preset;
	}
}
