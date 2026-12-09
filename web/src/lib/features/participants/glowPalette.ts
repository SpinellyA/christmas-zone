/** One quick-pick colour: its `#rrggbb` value and a name people can hear (colour is never the only cue). */
export interface GlowSwatch {
	readonly hex: string;
	readonly name: string;
}

/**
 * The sixteen curated glow colours, in hue order (how the pickers lay them out).
 * Every one is vivid and bright enough to glow on the black sky. Keep it in step with the API's `GlowPalette.cs`.
 * Sodium amber is left out on purpose: it still means the TCZ House, "live" and the winner.
 */
export const glowPalette: readonly GlowSwatch[] = [
	{ hex: '#ff4d5e', name: 'Lantern red' },
	{ hex: '#ff8a70', name: 'Coral' },
	{ hex: '#ff7a33', name: 'Ember orange' },
	{ hex: '#ffd23f', name: 'Marigold' },
	{ hex: '#c8f53b', name: 'Lime' },
	{ hex: '#4be36b', name: 'Green' },
	{ hex: '#2de3b5', name: 'Mint' },
	{ hex: '#33d6f0', name: 'Cyan' },
	{ hex: '#4c9bff', name: 'Blue' },
	{ hex: '#6f72ff', name: 'Indigo' },
	{ hex: '#a066ff', name: 'Violet' },
	{ hex: '#b7a6ff', name: 'Lavender' },
	{ hex: '#d65cff', name: 'Orchid' },
	{ hex: '#ff52c8', name: 'Magenta' },
	{ hex: '#ff5c8f', name: 'Pink' },
	{ hex: '#ff9ebf', name: 'Blush' }
];

/**
 * The order new people get colours in: every fifth swatch (5 and 16 share no factor, so it visits all sixteen),
 * so people invited one after another get colours far apart on the wheel.
 */
const assignmentOrder: readonly number[] = glowPalette.map((_, step) => (step * 5) % glowPalette.length);

/** FNV-1a over the slug's UTF-16 code units: the same number the API works out (`GlowPalette.SlugHash`). */
function slugHash(slug: string): number {
	const text = slug.toLowerCase();
	let hash = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) {
		hash ^= text.charCodeAt(i);
		hash = Math.imul(hash, 0x01000193) >>> 0;
	}
	return hash;
}

/**
 * The colour a new person gets: the first palette colour nobody has yet (in `assignmentOrder`);
 * once every colour is taken, one of the least-used, picked by the slug so it's always the same answer.
 */
export function defaultGlowColor(slug: string, colorsInUse: readonly string[]): string {
	const uses = new Map(glowPalette.map((swatch) => [swatch.hex, 0]));
	for (const color of colorsInUse) {
		const key = color.toLowerCase();
		if (uses.has(key)) {
			uses.set(key, (uses.get(key) ?? 0) + 1);
		}
	}
	const fewest = Math.min(...uses.values());
	const candidates = assignmentOrder
		.map((index) => glowPalette[index].hex)
		.filter((hex) => uses.get(hex) === fewest);
	if (fewest === 0) {
		return candidates[0];
	}
	return candidates[slugHash(slug) % candidates.length];
}

/** The swatch with this colour, or null for a custom one. */
export function swatchOf(color: string): GlowSwatch | null {
	return glowPalette.find((swatch) => swatch.hex === color.toLowerCase()) ?? null;
}
