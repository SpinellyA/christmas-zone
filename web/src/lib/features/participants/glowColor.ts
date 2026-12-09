/**
 * The maths behind a person's glow colour, the same rules as the API's `GlowColor.cs`:
 * only `#rrggbb` is accepted, and a colour too dark to glow on the black sky is brightened until it does.
 */

const hexPattern = /^#[0-9a-f]{6}$/i;

/** A colour glows on black once its contrast with #000 is at least 3:1 (WCAG's ratio for large text and UI parts). */
export const MIN_CONTRAST_ON_BLACK = 3;

/** What `normalizeGlowColor` gives back: the colour to store, and whether it had to be brightened. */
export interface NormalizedGlowColor {
	readonly color: string;
	readonly wasBrightened: boolean;
}

/** True for `#rrggbb` (any casing). Short forms, names and `rgb()` are refused. */
export function isGlowHex(value: string): boolean {
	return hexPattern.test(value.trim());
}

function channelsOf(hex: string): [number, number, number] {
	const value = Number.parseInt(hex.slice(1), 16);
	return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
}

function hexOf(red: number, green: number, blue: number): string {
	return `#${[red, green, blue].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

function linear(channel: number): number {
	const srgb = channel / 255;
	return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

/** WCAG relative luminance of `#rrggbb`: 0 for black, 1 for white. */
export function relativeLuminance(hex: string): number {
	const [red, green, blue] = channelsOf(hex);
	return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

/** How much `#rrggbb` stands out from pure black, from 1:1 (black) to 21:1 (white). */
export function contrastOnBlack(hex: string): number {
	return (relativeLuminance(hex) + 0.05) / 0.05;
}

/** Hue (0–360), saturation and lightness (0–1) of `#rrggbb`. */
function hslOf(hex: string): [number, number, number] {
	const [red, green, blue] = channelsOf(hex).map((channel) => channel / 255);
	const max = Math.max(red, green, blue);
	const min = Math.min(red, green, blue);
	const lightness = (max + min) / 2;
	const delta = max - min;
	if (delta === 0) {
		return [0, 0, lightness];
	}
	const saturation = delta / (1 - Math.abs(2 * lightness - 1));
	let hue: number;
	if (max === red) {
		hue = ((green - blue) / delta) % 6;
	} else if (max === green) {
		hue = (blue - red) / delta + 2;
	} else {
		hue = (red - green) / delta + 4;
	}
	hue *= 60;
	return [hue < 0 ? hue + 360 : hue, saturation, lightness];
}

function hexFromHsl(hue: number, saturation: number, lightness: number): string {
	const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
	const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
	const m = lightness - chroma / 2;
	const [red, green, blue] =
		hue < 60
			? [chroma, x, 0]
			: hue < 120
				? [x, chroma, 0]
				: hue < 180
					? [0, chroma, x]
					: hue < 240
						? [0, x, chroma]
						: hue < 300
							? [x, 0, chroma]
							: [chroma, 0, x];
	const toByte = (channel: number) => Math.min(255, Math.max(0, Math.round((channel + m) * 255)));
	return hexOf(toByte(red), toByte(green), toByte(blue));
}

/**
 * Makes a `#rrggbb` colour ready to store: lower case, and bright enough to glow on black.
 * A colour under 3:1 against black keeps its hue and saturation and has its lightness raised,
 * a thousandth at a time, just until it passes. Greys work the same way (black becomes #5a5a5a).
 * Throws for anything that isn't `#rrggbb`; check with `isGlowHex` first.
 */
export function normalizeGlowColor(value: string): NormalizedGlowColor {
	const trimmed = value.trim();
	if (!isGlowHex(trimmed)) {
		throw new Error(`Not a #rrggbb colour: ${value}`);
	}
	const color = trimmed.toLowerCase();
	if (contrastOnBlack(color) >= MIN_CONTRAST_ON_BLACK) {
		return { color, wasBrightened: false };
	}
	const [hue, saturation, lightness] = hslOf(color);
	for (let step = Math.ceil(lightness * 1000); step <= 1000; step++) {
		const lifted = hexFromHsl(hue, saturation, step / 1000);
		if (contrastOnBlack(lifted) >= MIN_CONTRAST_ON_BLACK) {
			return { color: lifted, wasBrightened: true };
		}
	}
	return { color: '#ffffff', wasBrightened: true };
}

/** What an avatar glows when a colour is missing or malformed: bright slate, the old neutral ring. */
export const FALLBACK_GLOW_COLOR = '#5d6679';

/** A colour safe to put in a style: the person's own `#rrggbb`, or the neutral fallback. */
export function glowColorOrFallback(value: string | null | undefined): string {
	return value && isGlowHex(value) ? value.trim().toLowerCase() : FALLBACK_GLOW_COLOR;
}

/** The message shown when a colour was brightened before saving. */
export const BRIGHTENED_MESSAGE = 'Brightened a little so it glows on the night sky.';
