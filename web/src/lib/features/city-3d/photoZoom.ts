/**
 * The photo's fly-in: where phones and the fallback zoom the picture so a friend's pin comes to the open part of the
 * view (beside the card on a desktop, above the sheet on a phone). Plain numbers; the poster applies them as a CSS
 * transform with a springy ease.
 */
export interface PhotoZoom {
	readonly x: number;
	readonly y: number;
	readonly scale: number;
}

export const NO_ZOOM: PhotoZoom = { x: 0, y: 0, scale: 1 };

/** How close the photo comes in. */
export const PHOTO_ZOOM_SCALE = 2.4;

export interface PhotoZoomInput {
	/** The pin, in CSS pixels from the stage's top-left, at zoom 1. */
	readonly pin: { readonly x: number; readonly y: number };
	/** The picture's box in the stage at zoom 1 (it covers the stage, so it may stick out past it). */
	readonly frame: { readonly left: number; readonly top: number; readonly width: number; readonly height: number };
	readonly stage: { readonly width: number; readonly height: number };
	/** Where in the stage the pin should end up. */
	readonly focus: { readonly x: number; readonly y: number };
	readonly scale?: number;
}

/**
 * The translate and scale (origin top-left) that bring the pin to the focus point, held so the zoomed picture still
 * covers the whole stage (no black edges past the photo).
 */
export function photoZoomFor(input: PhotoZoomInput): PhotoZoom {
	const scale = input.scale ?? PHOTO_ZOOM_SCALE;
	const { frame, stage } = input;
	const wantX = input.focus.x - scale * input.pin.x;
	const wantY = input.focus.y - scale * input.pin.y;
	// The zoomed picture's edges: left = x + scale·frame.left must stay ≤ 0, right must stay ≥ the stage's width.
	const minX = stage.width - scale * (frame.left + frame.width);
	const maxX = -scale * frame.left;
	const minY = stage.height - scale * (frame.top + frame.height);
	const maxY = -scale * frame.top;
	return {
		x: Math.round(clamp(wantX, minX, maxX) * 10) / 10,
		y: Math.round(clamp(wantY, minY, maxY) * 10) / 10,
		scale
	};
}

function clamp(value: number, min: number, max: number): number {
	return min > max ? (min + max) / 2 : Math.min(max, Math.max(min, value));
}
