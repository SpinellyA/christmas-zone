import type { HouseLightState } from '#lib/features/city-lights/cityLitFraction.ts';
import type { CityBuild } from './cityBuild.ts';
import type { CrewTower } from './crewTowers.ts';

/** Everything about the city that changes: the clock's build, the house light, and the crew's towers. */
export interface CityState {
	readonly build: CityBuild;
	readonly house: HouseLightState;
	readonly crew: readonly CrewTower[];
	/** The glow colours of the people who live at the TCZ House (`#RRGGBB`), gathered around it. */
	readonly residentColors: readonly string[];
}

/**
 * How a change should play:
 * - `arrive`: the first time the city is shown, it builds itself from bare plots up to where the clock says;
 * - `change`: later changes (a friend joins, the doors open) animate just what changed;
 * - `scrub`: the build-time scrubber is being dragged: the same as a change, with the waits cut short so the city
 *   keeps up with the finger, forwards or backwards;
 * - `still`: jump straight to the end state (reduced motion, or a jump in the demo clock).
 */
export type CityTransition = 'arrive' | 'change' | 'scrub' | 'still';
