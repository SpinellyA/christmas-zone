import type { CityTransition } from './cityState.ts';

/** The numbers the city's look follows: how much stands, how much is lit, and the TCZ House's glow. */
export interface TweenTargets {
	readonly built: number;
	readonly lit: number;
	/** The House's glow size: 1 waiting, bigger blazing, small as embers. */
	readonly houseGlow: number;
	/** The House's hillside neighbours, 0 to 1: on while it blazes. */
	readonly neighbours: number;
}

export interface CityTween {
	valuesAt(seconds: number): TweenTargets;
	/** True while anything is still moving (the renderer keeps asking for frames until it isn't). */
	isMovingAt(seconds: number): boolean;
}

/** How each kind of change plays out, in seconds: when each part starts and how long it takes. */
interface Timing {
	readonly builtDelay: number;
	readonly builtFor: number;
	readonly litDelay: number;
	readonly litFor: number;
	readonly houseDelay: number;
	readonly houseFor: number;
}

const TIMINGS: Record<CityTransition, Timing> = {
	// The first look: towers rise from bare plots, then the lights sweep on, then the House.
	arrive: { builtDelay: 0, builtFor: 3.4, litDelay: 1.1, litFor: 3.2, houseDelay: 3.2, houseFor: 0.7 },
	change: { builtDelay: 0, builtFor: 1.6, litDelay: 0.2, litFor: 1.4, houseDelay: 0.3, houseFor: 0.7 },
	// The scrubber is being dragged: keep up with the finger.
	scrub: { builtDelay: 0, builtFor: 0.35, litDelay: 0, litFor: 0.35, houseDelay: 0, houseFor: 0.3 },
	still: { builtDelay: 0, builtFor: 0, litDelay: 0, litFor: 0, houseDelay: 0, houseFor: 0 }
};

const ARRIVE_FROM: TweenTargets = { built: 0, lit: 0, houseGlow: 0, neighbours: 0 };

/** Builds decelerate (a storey at a time, slowing as it tops out); lights sweep on at an even pace. */
function easeOut(progress: number): number {
	return 1 - Math.pow(1 - progress, 3);
}

function part(from: number, to: number, start: number, duration: number, seconds: number, ease: (p: number) => number): number {
	if (duration <= 0 || seconds >= start + duration) {
		return to;
	}
	if (seconds <= start) {
		return from;
	}
	return from + (to - from) * ease((seconds - start) / duration);
}

export function cityTween(current: TweenTargets, to: TweenTargets, transition: CityTransition, startsAt: number): CityTween {
	const from = transition === 'arrive' ? ARRIVE_FROM : current;
	const timing = TIMINGS[transition];
	const endsAt =
		startsAt +
		Math.max(timing.builtDelay + timing.builtFor, timing.litDelay + timing.litFor, timing.houseDelay + timing.houseFor);
	return {
		valuesAt(seconds) {
			const elapsed = seconds - startsAt;
			return {
				built: part(from.built, to.built, timing.builtDelay, timing.builtFor, elapsed, easeOut),
				lit: part(from.lit, to.lit, timing.litDelay, timing.litFor, elapsed, (p) => p),
				houseGlow: part(from.houseGlow, to.houseGlow, timing.houseDelay, timing.houseFor, elapsed, easeOut),
				neighbours: part(from.neighbours, to.neighbours, timing.houseDelay, timing.houseFor, elapsed, easeOut)
			};
		},
		isMovingAt(seconds) {
			return seconds < endsAt;
		}
	};
}

/** The House's glow for each of its states. */
export function houseGlowFor(state: 'waiting' | 'blazing' | 'embers'): { houseGlow: number; neighbours: number } {
	if (state === 'blazing') {
		return { houseGlow: 1.9, neighbours: 1 };
	}
	return state === 'embers' ? { houseGlow: 0.45, neighbours: 0.25 } : { houseGlow: 1, neighbours: 0 };
}
