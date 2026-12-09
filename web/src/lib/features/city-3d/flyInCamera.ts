import type { LngLat } from './cebuGeo.ts';
import type { MapCamera } from './mapCamera.ts';

/**
 * How the map's camera comes in to a friend's light: close over their glow, tipped down at it, turning a little on
 * the way so the arrival reads as a swoop, then circling slowly.
 */
export const FLY_IN = {
	/** Close enough to see their street, still with the city around it (the map tops out at 15). */
	zoom: 15,
	/** Steep enough to see the tower stand up, flat enough to keep the horizon out of the card's way. */
	pitch: 62,
	/** How far the camera turns during the flight, in degrees. */
	swing: -24,
	durationMs: 2400,
	returnMs: 1800,
	/** The slow circle around their glow, in degrees a second. */
	orbitDegreesPerSecond: 8,
	/** The circle waits this long after the visitor last touched the view. */
	resumeAfterMs: 4000
} as const;

/** The camera over a friend's light (or the House), starting from wherever it's facing now. */
export function flyInCameraFor(at: LngLat, currentBearing: number): MapCamera {
	return {
		center: [at.lng, at.lat],
		zoom: FLY_IN.zoom,
		pitch: FLY_IN.pitch,
		bearing: currentBearing + FLY_IN.swing
	};
}

/** Where the circle has got to after some seconds of circling, from where it started. */
export function orbitBearing(startBearing: number, seconds: number, degreesPerSecond: number = FLY_IN.orbitDegreesPerSecond): number {
	return (startBearing + seconds * degreesPerSecond) % 360;
}
