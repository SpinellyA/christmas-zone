/**
 * The Busay Overlook palette (DESIGN.md) as red/green/blue from 0 to 1, for the GPU and the map style.
 */
export type Rgb = readonly [number, number, number];

export function rgbFromHex(value: string): Rgb {
	const number = Number.parseInt(value.slice(1), 16);
	return [((number >> 16) & 255) / 255, ((number >> 8) & 255) / 255, (number & 255) / 255];
}

export const cityPalette = {
	sky: '#000000',
	/** Land is a hair off black, so the coast reads against the sea without a glow. */
	land: '#040507',
	city: '#eef3ff',
	sodium: '#ffb347',
	/** The core of a major road: sodium at its brightest. */
	sodiumCore: '#ffd08a',
	led: '#dfe7ff',
	dimBlue: '#6f86bd',
	ledCyan: '#5ce1ff',
	deepIndigo: '#5b4fff',
	slate: '#3b4252',
	slateBright: '#5d6679',
	/** Building faces: black, with the faintest slate so the blocks read against the ground. */
	facade: '#07080b',
	roof: '#0b0c10'
} as const;
