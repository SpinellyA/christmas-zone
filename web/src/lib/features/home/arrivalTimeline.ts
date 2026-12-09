import type { gsap as GsapInstance } from 'gsap';
import type { SplitText as SplitTextClass } from 'gsap/SplitText';
import {
	type ArrivalBeat,
	type ArrivalPlan,
	CREW_UNLIT_OPACITY,
	crewRowStrike,
	LABEL_DELAY,
	LABEL_SECONDS,
	LEADER_SECONDS,
	type LightStep,
	SETTLE_SECONDS,
	SETTLE_STAGGER,
	UNLIT_OPACITY
} from './arrivalPlan.ts';

type Gsap = typeof GsapInstance;
type Split = InstanceType<typeof SplitTextClass>;
type Timeline = ReturnType<Gsap['timeline']>;
type Animation = Timeline | ReturnType<Gsap['to']>;

/** The landing page's elements the arrival moves. */
export interface ArrivalParts {
	readonly title: HTMLElement;
	/** The title's words ("The", "Christmas", "Zone"), each split into letters. */
	readonly titleWords: readonly HTMLElement[];
	/** The date line, the actions and the countdown. */
	readonly facts: readonly HTMLElement[];
	/** The House's leader and label as they are right now: the flat overlook's, or the 3D city's once it's up. */
	findHouse(): { leader: HTMLElement | null; label: HTMLElement | null };
	readonly crewRows: readonly HTMLElement[];
}

export interface ArrivalHooks {
	/** Hand over to the 3D city: its build starts now. */
	releaseCity(): void;
	/** The House's leader and label are taking over from the page's CSS hold. */
	onHouseShown(): void;
	/** Every timed beat has played (the crew rows may still be waiting for the scroll). */
	onComplete(): void;
}

/** What GSAP leaves inline is cleared at the end, so the components' own CSS is back in charge. */
const CLEARED = 'opacity,transform,transformOrigin';
/** The settle ease, the same curve as `--tcz-ease`. */
const SETTLE_EASE = 'expo.out';

/**
 * Plays an arrival plan with GSAP: the title's letters strike on (SplitText), the facts settle, the city is
 * released, the House's leader draws up, and the crew rows strike on as they scroll in.
 * `finish()` stops wherever it is and leaves everything in its final state; it's safe to call more than once.
 */
export class ArrivalTimeline {
	readonly #gsap: Gsap;
	readonly #SplitText: typeof SplitTextClass;
	readonly #parts: ArrivalParts;
	readonly #plan: ArrivalPlan;
	readonly #hooks: ArrivalHooks;
	readonly #timeline: Timeline;
	readonly #extras: Animation[] = [];
	readonly #touched = new Set<Element>();
	#splits: Split[] = [];
	#titleLabel: string | null = null;
	#crewWatch: IntersectionObserver | null = null;

	constructor(gsap: Gsap, SplitText: typeof SplitTextClass, parts: ArrivalParts, plan: ArrivalPlan, hooks: ArrivalHooks) {
		this.#gsap = gsap;
		this.#SplitText = SplitText;
		this.#parts = parts;
		this.#plan = plan;
		this.#hooks = hooks;
		this.#timeline = gsap.timeline({ paused: true, onComplete: () => hooks.onComplete() });
	}

	/** Sets every element's starting state (in this same frame) and plays. */
	play(): void {
		this.#plan.beats.forEach((beat) => this.#add(beat));
		this.#timeline.play(0);
	}

	finish(): void {
		this.#timeline.kill();
		this.#extras.forEach((animation) => animation.kill());
		this.#extras.length = 0;
		this.#crewWatch?.disconnect();
		this.#crewWatch = null;
		this.#restoreTitle();
		if (this.#touched.size > 0) {
			this.#gsap.set([...this.#touched], { clearProps: CLEARED });
			this.#touched.clear();
		}
		this.#hooks.releaseCity();
	}

	#add(beat: ArrivalBeat): void {
		switch (beat.kind) {
			case 'title':
				this.#addTitle(beat.strikes);
				return;
			case 'facts':
				this.#addFacts(beat.at);
				return;
			case 'city':
				this.#timeline.call(() => this.#hooks.releaseCity(), [], beat.at);
				return;
			case 'house':
				this.#timeline.call(() => this.#showHouse(), [], beat.at);
				return;
			case 'crew':
				this.#watchCrew();
				return;
		}
	}

	/** Splits each word into letters, sets them unlit, and schedules every letter's strike. */
	#addTitle(strikes: Extract<ArrivalBeat, { kind: 'title' }>['strikes']): void {
		const title = this.#parts.title;
		// While split, the heading is named by its full text and the letter pieces stay out of the reading.
		this.#titleLabel = title.getAttribute('aria-label');
		title.setAttribute('aria-label', title.textContent?.trim() ?? '');
		this.#splits = this.#parts.titleWords.map((word) => {
			word.setAttribute('aria-hidden', 'true');
			return this.#SplitText.create(word, { type: 'chars', tag: 'span', aria: 'none' });
		});
		const letters = this.#splits.map((split) => split.chars);
		this.#gsap.set(letters.flat(), { opacity: UNLIT_OPACITY });

		let lastStep = 0;
		strikes.forEach((strike) => {
			const letter = letters[strike.word]?.[strike.char];
			if (letter) {
				lastStep = Math.max(lastStep, this.#addSteps(this.#timeline, letter, strike.steps));
			}
		});
		// Once lit, the letters go back to being one run of text, with its kerning.
		this.#timeline.call(() => this.#restoreTitle(), [], lastStep + 0.05);
	}

	#addFacts(at: number): void {
		const facts = [...this.#parts.facts];
		facts.forEach((fact) => this.#touched.add(fact));
		this.#timeline.fromTo(
			facts,
			{ opacity: 0, y: 8 },
			{
				opacity: 1,
				y: 0,
				duration: SETTLE_SECONDS,
				ease: SETTLE_EASE,
				stagger: SETTLE_STAGGER,
				clearProps: CLEARED
			},
			at
		);
	}

	/** The leader draws up from the House's light, then the label settles on top of it. */
	#showHouse(): void {
		const { leader, label } = this.#parts.findHouse();
		if (leader) {
			this.#touched.add(leader);
			this.#extras.push(
				this.#gsap.fromTo(
					leader,
					{ scaleY: 0, opacity: 1, transformOrigin: '50% 100%' },
					{ scaleY: 1, duration: LEADER_SECONDS, ease: 'power3.out', clearProps: CLEARED }
				)
			);
		}
		if (label) {
			this.#touched.add(label);
			this.#extras.push(
				this.#gsap.fromTo(
					label,
					{ opacity: 0, y: 4 },
					{
						opacity: 1,
						y: 0,
						delay: LABEL_DELAY,
						duration: LABEL_SECONDS,
						ease: SETTLE_EASE,
						clearProps: CLEARED
					}
				)
			);
		}
		// The tweens above have set their starting state already, so the CSS hold can let go in this same frame.
		this.#hooks.onHouseShown();
	}

	/** The crew rows wait unlit below the fold, and strike on in a short stagger as they scroll in. */
	#watchCrew(): void {
		const rows = this.#parts.crewRows;
		const lights = rows.flatMap((row) => partOf(row, '.person-avatar'));
		const names = rows.flatMap((row) => partOf(row, '[data-arrival-part="crew-text"]'));
		[...lights, ...names].forEach((element) => this.#touched.add(element));
		this.#gsap.set(lights, { opacity: CREW_UNLIT_OPACITY });
		this.#gsap.set(names, { opacity: 0, y: 6 });

		this.#crewWatch = new IntersectionObserver(
			(entries) => {
				const arrived = entries
					.filter((entry) => entry.isIntersecting)
					.map((entry) => entry.target as HTMLElement)
					.sort((a, b) => rows.indexOf(a) - rows.indexOf(b));
				arrived.forEach((row, position) => {
					this.#crewWatch?.unobserve(row);
					this.#strikeRow(row, position);
				});
			},
			{ rootMargin: '0px 0px -8% 0px' }
		);
		rows.forEach((row) => this.#crewWatch?.observe(row));
	}

	#strikeRow(row: HTMLElement, position: number): void {
		const { light: steps, textAt } = crewRowStrike(position);
		const strike = this.#gsap.timeline();
		partOf(row, '.person-avatar').forEach((light) => {
			const end = this.#addSteps(strike, light, steps);
			strike.set(light, { clearProps: 'opacity' }, end + 0.01);
		});
		partOf(row, '[data-arrival-part="crew-text"]').forEach((name) =>
			strike.to(
				name,
				{ opacity: 1, y: 0, duration: 0.35, ease: SETTLE_EASE, clearProps: CLEARED },
				textAt
			)
		);
		this.#extras.push(strike);
	}

	/** Schedules a light's opacity steps on `timeline`. Returns when the last one lands. */
	#addSteps(timeline: Timeline, target: Element, steps: readonly LightStep[]): number {
		steps.forEach((step) => timeline.set(target, { opacity: step.opacity }, step.at));
		return Math.max(0, ...steps.map((step) => step.at));
	}

	#restoreTitle(): void {
		if (this.#splits.length === 0) {
			return;
		}
		this.#splits.forEach((split) => split.revert());
		this.#splits = [];
		this.#parts.titleWords.forEach((word) => word.removeAttribute('aria-hidden'));
		const title = this.#parts.title;
		if (this.#titleLabel === null) {
			title.removeAttribute('aria-label');
		} else {
			title.setAttribute('aria-label', this.#titleLabel);
		}
	}
}

function partOf(row: HTMLElement, selector: string): HTMLElement[] {
	return [...row.querySelectorAll<HTMLElement>(selector)];
}
