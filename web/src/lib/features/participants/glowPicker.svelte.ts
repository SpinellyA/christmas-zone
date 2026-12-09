import { ApiProblem } from '#lib/shared/http/apiProblem.ts';
import {
	BRIGHTENED_MESSAGE,
	glowColorOrFallback,
	isGlowHex,
	normalizeGlowColor
} from './glowColor.ts';
import type { GlowColorService } from './glowColorService.ts';

const SAVE_FAILED = "Couldn't save your colour. Check your connection and try again.";

/**
 * The state behind "Your glow" on your player card. Picking a colour shows it straight away (optimistic) and saves
 * it; if saving fails, the colour goes back to what was saved and the problem is said. A colour too dark to glow
 * is brightened here first, the way the API will, so the preview is already the stored colour.
 */
export class GlowPicker {
	/** The colour on show: the saved one, or the one being picked or saved. */
	shown: string = $state('');
	/** A note for the person: why their colour changed, or what went wrong. */
	note: string | null = $state(null);
	isProblem = $state(false);
	isSaving = $state(false);

	#saved: string;
	#latestRequest = 0;
	readonly #slug: string;
	readonly #service: GlowColorService;

	constructor(slug: string, savedColor: string, service: GlowColorService) {
		this.#slug = slug;
		this.#service = service;
		this.#saved = glowColorOrFallback(savedColor);
		this.shown = this.#saved;
	}

	/** The colour someone else saved (the guest list read again): show it unless a pick is on its way. */
	syncSaved(color: string): void {
		this.#saved = glowColorOrFallback(color);
		if (!this.isSaving) {
			this.shown = this.#saved;
		}
	}

	/** While the custom picker is being dragged: preview only, nothing is saved. */
	preview(color: string): void {
		if (isGlowHex(color)) {
			this.shown = normalizeGlowColor(color).color;
		}
	}

	/** A quick-pick swatch, or the custom picker let go: show it and save it. */
	async choose(color: string): Promise<void> {
		if (!isGlowHex(color)) {
			return;
		}
		const local = normalizeGlowColor(color);
		const request = ++this.#latestRequest;
		this.shown = local.color;
		this.#say(local.wasBrightened ? BRIGHTENED_MESSAGE : null, false);
		this.isSaving = true;
		try {
			const saved = await this.#service.setMyColor(this.#slug, color);
			if (request !== this.#latestRequest) {
				return;
			}
			this.#saved = saved.color;
			this.shown = saved.color;
			this.#say(saved.wasBrightened ? BRIGHTENED_MESSAGE : null, false);
		} catch (error) {
			if (request !== this.#latestRequest) {
				return;
			}
			this.shown = this.#saved;
			const message = error instanceof ApiProblem ? error.messages[0] : undefined;
			this.#say(message ?? SAVE_FAILED, true);
		} finally {
			if (request === this.#latestRequest) {
				this.isSaving = false;
			}
		}
	}

	#say(note: string | null, isProblem: boolean): void {
		this.note = note;
		this.isProblem = isProblem;
	}
}
