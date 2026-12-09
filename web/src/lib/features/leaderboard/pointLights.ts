/** A score drawn as a string of lights: one light per point, up to a limit, then "+n" for the rest. */
export interface PointLights {
	/** How many lights to draw. */
	readonly shown: number;
	/** Points beyond the limit, written as "+n" after the lights (0 when they all fit). */
	readonly extra: number;
}

/** Enough room for a strong night (five wins is 25 points) before the string runs long on a phone. */
export const MAX_POINT_LIGHTS = 30;

export function pointLightsFor(points: number, limit = MAX_POINT_LIGHTS): PointLights {
	const whole = Math.max(0, Math.floor(points));
	const shown = Math.min(whole, limit);
	return { shown, extra: whole - shown };
}
