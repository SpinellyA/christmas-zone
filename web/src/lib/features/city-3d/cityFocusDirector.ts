import type { CityTarget } from './cityTarget.ts';
import { FLY_IN } from './flyInCamera.ts';
import { FlyInMachine, type FlyInEffect, type FlyInPhase } from './flyInMachine.ts';

/**
 * What moves the view for a fly-in: the live map's camera, or the photo's zoom. Promises settle when the move is
 * done (or has been replaced by another one).
 */
export interface FocusCamera {
	flyTo(target: CityTarget, animate: boolean): Promise<void>;
	flyHome(animate: boolean): Promise<void>;
	startOrbit(): void;
	stopOrbit(): void;
}

/**
 * Runs a fly-in: takes taps, Esc and the visitor's touches, steps the machine, and has the camera carry out what it
 * says. A move that's overtaken by a newer one (tapping someone else mid-flight) is ignored when it lands.
 */
export class CityFocusDirector {
	readonly #machine: FlyInMachine;
	readonly #onChange: (phase: FlyInPhase, target: CityTarget | null) => void;
	#camera: FocusCamera | null = null;
	#move = 0;
	#resumeTimer: ReturnType<typeof setTimeout> | undefined;

	constructor(reducedMotion: boolean, onChange: (phase: FlyInPhase, target: CityTarget | null) => void) {
		this.#machine = new FlyInMachine(reducedMotion);
		this.#onChange = onChange;
	}

	get phase(): FlyInPhase {
		return this.#machine.phase;
	}

	get target(): CityTarget | null {
		return this.#machine.target;
	}

	/** Fly to someone's light (or the House) with this camera. */
	open(target: CityTarget, camera: FocusCamera): void {
		const hasNewCamera = this.#camera !== null && this.#camera !== camera;
		if (hasNewCamera) {
			this.#camera?.stopOrbit();
		}
		this.#camera = camera;
		const effect = this.#machine.open(target);
		this.#run(effect.kind === 'none' && hasNewCamera ? this.#machine.refly() : effect);
	}

	close(): void {
		clearTimeout(this.#resumeTimer);
		this.#run(this.#machine.close());
	}

	/** The visitor is touching the view: the circle pauses, and picks up again once they've left it alone. */
	interact(): void {
		if (!this.#machine.isOpen) {
			return;
		}
		this.#run(this.#machine.interact());
		clearTimeout(this.#resumeTimer);
		this.#resumeTimer = setTimeout(() => this.#run(this.#machine.resume()), FLY_IN.resumeAfterMs);
	}

	dispose(): void {
		clearTimeout(this.#resumeTimer);
		this.#camera?.stopOrbit();
		this.#move++;
	}

	#run(effect: FlyInEffect): void {
		const camera = this.#camera;
		this.#notify();
		if (!camera) {
			return;
		}
		switch (effect.kind) {
			case 'fly': {
				camera.stopOrbit();
				const move = ++this.#move;
				void camera.flyTo(effect.target, effect.animate).then(() => {
					if (move === this.#move) {
						this.#run(this.#machine.arrived());
					}
				});
				break;
			}
			case 'return': {
				camera.stopOrbit();
				const move = ++this.#move;
				void camera.flyHome(effect.animate).then(() => {
					if (move === this.#move) {
						this.#run(this.#machine.closed());
					}
				});
				break;
			}
			case 'start-orbit':
				camera.startOrbit();
				break;
			case 'stop-orbit':
				camera.stopOrbit();
				break;
		}
	}

	#notify(): void {
		this.#onChange(this.#machine.phase, this.#machine.target);
	}
}
