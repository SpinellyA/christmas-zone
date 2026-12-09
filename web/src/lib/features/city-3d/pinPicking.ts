import { TAP_SLOP } from './screenPicking.ts';

/** How far from a pin's middle a pointer still picks it, in CSS pixels: the pin is small, fingers aren't. */
const PIN_REACH = 6 + TAP_SLOP;

/**
 * The pin nearest a pointer on the photo, if one is within reach: a friend's slug, or the House's key. Pins say what
 * they are in `data-city-target`.
 */
export function pinNearest(stage: HTMLElement, clientX: number, clientY: number): string | null {
	let best: { key: string; distance: number } | null = null;
	for (const pin of stage.querySelectorAll<HTMLElement>('[data-city-target]')) {
		const box = pin.getBoundingClientRect();
		const distance = Math.hypot(clientX - (box.left + box.width / 2), clientY - (box.top + box.height / 2));
		const key = pin.dataset.cityTarget;
		const reach = PIN_REACH + Math.max(0, box.width / 2 - 4);
		if (key && distance <= reach && (best === null || distance < best.distance)) {
			best = { key, distance };
		}
	}
	return best?.key ?? null;
}
