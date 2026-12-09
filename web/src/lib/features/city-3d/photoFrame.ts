import type { PhotoPoint } from './crewQuarter.ts';

/**
 * The poster photo comes in two crops of the same original (3840 × 2560): a wide one for desktops and the TV, with
 * most of the empty sky cut away, and a tighter one around the city for phones. Spots on the photo are kept in the
 * original's coordinates and placed on whichever crop is showing.
 */
export interface PhotoCrop {
	/** The crop's left and top edges, and its width and height, as shares of the original. */
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
	/** The crop's width over its height, in pixels. */
	readonly aspect: number;
	readonly avif: string;
	readonly webp: string;
}

const ORIGINAL_ASPECT = 3840 / 2560;

function crop(x: number, y: number, width: number, height: number, file: string): PhotoCrop {
	return {
		x,
		y,
		width,
		height,
		aspect: Math.round(((width * ORIGINAL_ASPECT) / height) * 1000) / 1000,
		avif: `/city/${file}.avif`,
		webp: `/city/${file}.webp`
	};
}

export const PHOTO_CROPS = {
	wide: crop(0, 0.3, 1, 0.7, 'cebu-from-busay-1920'),
	phone: crop(0.2, 0.38, 0.6, 0.52, 'cebu-from-busay-phone-1080')
} as const;

/** The phone crop is used below this width (the site's phone breakpoint). */
export const PHONE_CROP_MAX_WIDTH = 759;

/** Where a spot of the original lands on a crop, as shares of the crop (0 to 1; outside means cropped away). */
export function onCrop(point: PhotoPoint, frame: PhotoCrop): PhotoPoint {
	return {
		u: Math.round(((point.u - frame.x) / frame.width) * 10000) / 10000,
		v: Math.round(((point.v - frame.y) / frame.height) * 10000) / 10000
	};
}

/** The city's band on the original: pins never go up into the sky or down past the Busay ridge. */
const CITY_BAND = { top: 0.44, bottom: 0.88 } as const;
/** Pins keep this share of the crop clear at its sides. */
const SIDE_MARGIN = 0.04;

/**
 * Where a pin sits on a crop, held inside it and inside the city's band: a friend placed off to the side of the
 * view (Talamban, Talisay, Mactan on a phone) sits at the edge, in the direction of their home.
 */
export function spotOnCrop(point: PhotoPoint, frame: PhotoCrop): PhotoPoint {
	const held = { u: point.u, v: Math.min(CITY_BAND.bottom, Math.max(CITY_BAND.top, point.v)) };
	const spot = onCrop(held, frame);
	return {
		u: squeezeIntoEdges(spot.u, onCrop({ u: -0.4, v: 0 }, frame).u, onCrop({ u: 1.4, v: 0 }, frame).u),
		v: Math.min(1 - SIDE_MARGIN, Math.max(SIDE_MARGIN, spot.v))
	};
}

/** How wide a band at each side of a crop takes the places beyond it. */
const EDGE_BAND = 0.1;

/**
 * Inside the crop, a pin stays where the photo has it. Places past a side (cut off by the phone crop, or off the
 * view entirely) are squeezed, in order, into a thin band along that edge, so they stay apart and point the right way.
 */
function squeezeIntoEdges(share: number, farLeft: number, farRight: number): number {
	const inner = { low: SIDE_MARGIN + EDGE_BAND, high: 1 - SIDE_MARGIN - EDGE_BAND };
	if (share < inner.low) {
		const from = Math.min(farLeft, share);
		return SIDE_MARGIN + ((share - from) / Math.max(1e-6, inner.low - from)) * EDGE_BAND;
	}
	if (share > inner.high) {
		const to = Math.max(farRight, share);
		return 1 - SIDE_MARGIN - ((to - share) / Math.max(1e-6, to - inner.high)) * EDGE_BAND;
	}
	return share;
}

export function isOnCrop(point: PhotoPoint, frame: PhotoCrop): boolean {
	const spot = onCrop(point, frame);
	return spot.u >= 0 && spot.u <= 1 && spot.v >= 0 && spot.v <= 1;
}

/**
 * How near a spot is, 0 (the far shore) to 1 (the ridge in the foreground), from how low it sits on the original.
 * The parallax moves near things more than far ones; the shader and the pins use the same curve.
 */
export function photoDepth(v: number): number {
	return Math.pow(Math.min(1, Math.max(0, (v - 0.42) / 0.5)), 1.4);
}
