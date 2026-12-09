import { sameTarget, type CityTarget } from './cityTarget.ts';

/**
 * Where a fly-in is:
 * - `idle`: the overview, no card;
 * - `flying`: the camera is on its way to someone's light (the card is already sliding in);
 * - `orbiting`: arrived, slowly circling their glow;
 * - `holding`: arrived and still: the visitor is interacting (the orbit waits), or motion is reduced;
 * - `closing`: the card is gone and the camera is on its way back to the overview.
 */
export type FlyInPhase = 'idle' | 'flying' | 'orbiting' | 'holding' | 'closing';

/** What the camera has to do after a step: the director carries it out. */
export type FlyInEffect =
	| { readonly kind: 'fly'; readonly target: CityTarget; readonly animate: boolean }
	| { readonly kind: 'start-orbit' }
	| { readonly kind: 'stop-orbit' }
	| { readonly kind: 'return'; readonly animate: boolean }
	| { readonly kind: 'none' };

const NONE: FlyInEffect = { kind: 'none' };

/**
 * The fly-in's rules, with no camera or timers in it: open someone (fly, then orbit), interact (the orbit pauses),
 * resume, close (fly back), closed. With reduced motion the camera jumps instead of flying and never orbits.
 */
export class FlyInMachine {
	#phase: FlyInPhase = 'idle';
	#target: CityTarget | null = null;
	readonly #reducedMotion: boolean;

	constructor(reducedMotion: boolean) {
		this.#reducedMotion = reducedMotion;
	}

	get phase(): FlyInPhase {
		return this.#phase;
	}

	/** Who the card is about; null while idle or closing. */
	get target(): CityTarget | null {
		return this.#phase === 'idle' || this.#phase === 'closing' ? null : this.#target;
	}

	get isOpen(): boolean {
		return this.target !== null;
	}

	open(target: CityTarget): FlyInEffect {
		if (this.isOpen && sameTarget(this.#target, target)) {
			return NONE;
		}
		this.#target = target;
		if (this.#reducedMotion) {
			this.#phase = 'holding';
			return { kind: 'fly', target, animate: false };
		}
		this.#phase = 'flying';
		return { kind: 'fly', target, animate: true };
	}

	/** The view changed under an open card (the map took over from the photo): fly to the same light again. */
	refly(): FlyInEffect {
		if (!this.isOpen || !this.#target) {
			return NONE;
		}
		this.#phase = this.#reducedMotion ? 'holding' : 'flying';
		return { kind: 'fly', target: this.#target, animate: !this.#reducedMotion };
	}

	/** The camera got there. */
	arrived(): FlyInEffect {
		if (this.#phase !== 'flying') {
			return NONE;
		}
		if (this.#reducedMotion) {
			this.#phase = 'holding';
			return NONE;
		}
		this.#phase = 'orbiting';
		return { kind: 'start-orbit' };
	}

	/** The visitor touched the view: the orbit waits for them. */
	interact(): FlyInEffect {
		if (this.#phase !== 'orbiting') {
			return NONE;
		}
		this.#phase = 'holding';
		return { kind: 'stop-orbit' };
	}

	/** They've left it alone for a while: circle again. */
	resume(): FlyInEffect {
		if (this.#phase !== 'holding' || this.#reducedMotion) {
			return NONE;
		}
		this.#phase = 'orbiting';
		return { kind: 'start-orbit' };
	}

	close(): FlyInEffect {
		if (!this.isOpen) {
			return NONE;
		}
		if (this.#reducedMotion) {
			this.#phase = 'idle';
			this.#target = null;
			return { kind: 'return', animate: false };
		}
		this.#phase = 'closing';
		return { kind: 'return', animate: true };
	}

	/** The camera is back over the whole city. */
	closed(): FlyInEffect {
		if (this.#phase === 'closing') {
			this.#phase = 'idle';
			this.#target = null;
		}
		return NONE;
	}
}
