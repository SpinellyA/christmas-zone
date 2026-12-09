/** The three kinds of light in the view: sodium street lamps, white LEDs, and the odd dim blue screen. */
export type LightTone = 'sodium' | 'led' | 'blue';

/** How far away a light is. Far lights are drawn dimmer, so the city fades toward the horizon without any haze. */
export type LightDistance = 'far' | 'mid' | 'near';

/**
 * One dot of the city. Positions are fractions of the field (0 to 1), so the same layout fits a phone and a TV.
 * y = 0 is the horizon at the top of the field, y = 1 the hillside right below the viewer.
 */
export interface CityLight {
	readonly x: number;
	readonly y: number;
	/** Radius in screen pixels. Far lights are smaller. */
	readonly radius: number;
	readonly tone: LightTone;
	/** When this light switches on, from 0 (first) to 1 (last). It's on while rank < the lit fraction. */
	readonly rank: number;
	/** Far-away detail that phones skip, so a narrow field doesn't turn into a smear. */
	readonly isDetail: boolean;
	/** Far and middle-distance lights are drawn dimmer than near ones. */
	readonly distance: LightDistance;
	/** Set for the few lights that twinkle: one slow, irregular flicker cycle. */
	readonly flicker: LightFlicker | null;
}

export interface LightFlicker {
	/** Seconds per cycle, between 2 and 6. */
	readonly duration: number;
	/** Seconds before the first cycle, so the twinkles never line up. */
	readonly delay: number;
}
