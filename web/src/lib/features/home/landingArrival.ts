import type { CityArrivalGate } from '#lib/features/city-3d/cityArrivalGate.ts';
import { supportsWebGL } from '#lib/features/city-3d/webglSupport.ts';
import { arrivalMemory } from './arrivalMemory.ts';
import { type ArrivalConditions, type ArrivalMode, planArrival } from './arrivalPlan.ts';
import { canStartAfterHold, CSS_HOLD_MS, playDeadlineMs, SafetyReveal } from './arrivalSafety.ts';
import { type ArrivalParts, ArrivalTimeline } from './arrivalTimeline.ts';

export interface LandingArrivalOptions {
	readonly mode: ArrivalMode;
	/** Holds the 3D city's build until the title hands over to it. */
	readonly cityGate: CityArrivalGate;
}

/** The 3D city starts loading this close to the viewport (the stage controller's own margin). */
const CITY_NEAR_PX = 300;
/** The name of the page's CSS keyframes that hold the title unlit until the timeline takes over. */
const HOLD_ANIMATION = 'arrival-hold';

/**
 * A Svelte action on the landing page's wrapper that plays the arrival once per page load. It loads GSAP and
 * SplitText in their own chunk, finds the parts, plans the sequence for what's on screen, and plays it. The
 * wrapper's `data-arrival-state` tells the page's CSS who is in charge: none yet (the CSS holds the title
 * unlit), `playing`, `played` or `still` (everything final).
 * Whatever goes wrong, a safety reveal shows everything; unmounting stops it all and releases the city.
 */
export function landingArrival(node: HTMLElement, options: LandingArrivalOptions): { destroy(): void } {
	const { cityGate } = options;
	if (options.mode === 'still') {
		node.dataset.arrivalState = 'still';
		cityGate.release();
		return { destroy() {} };
	}
	arrivalMemory.markPlayed();

	let timeline: ArrivalTimeline | null = null;
	let isDestroyed = false;
	const showFinal = (): void => {
		timeline?.finish();
		timeline = null;
		node.dataset.arrivalState = 'still';
		cityGate.release();
	};
	// GSAP has until the CSS hold lets go to arrive; after that the page is simply shown.
	const safety = new SafetyReveal(showFinal, CSS_HOLD_MS);

	loadGsap()
		.then(({ gsap, SplitText }) => {
			if (isDestroyed || safety.isDone) {
				return;
			}
			const parts = findParts(node);
			if (!parts || !canStartAfterHold(holdElapsed(parts.title))) {
				safety.revealNow();
				return;
			}
			const conditions = conditionsFor(node, parts);
			const plan = planArrival(
				parts.titleWords.map((word) => word.textContent?.length ?? 0),
				conditions
			);
			if (!conditions.cityBuildsNow) {
				// The city isn't about to build (no WebGL, or it's out of sight): it arrives on its own when it does.
				cityGate.release();
			}
			timeline = new ArrivalTimeline(gsap, SplitText, parts, plan, {
				releaseCity: () => cityGate.release(),
				onHouseShown: () => (node.dataset.arrivalHouse = 'shown'),
				onComplete: () => {
					safety.cancel();
					node.dataset.arrivalState = 'played';
				}
			});
			timeline.play();
			// Same frame as the timeline's starting state: the CSS hold hands over to GSAP.
			node.dataset.arrivalState = 'playing';
			safety.reschedule(playDeadlineMs(plan.endsAt));
		})
		.catch(() => safety.revealNow());

	return {
		destroy() {
			isDestroyed = true;
			safety.cancel();
			timeline?.finish();
			timeline = null;
			cityGate.release();
		}
	};
}

async function loadGsap() {
	const [{ gsap }, { SplitText }] = await Promise.all([import('gsap'), import('gsap/SplitText')]);
	gsap.registerPlugin(SplitText);
	return { gsap, SplitText };
}

function findParts(node: HTMLElement): ArrivalParts | null {
	const title = node.querySelector<HTMLElement>('[data-arrival-part="title"]');
	if (!title) {
		return null;
	}
	return {
		title,
		titleWords: [...title.querySelectorAll<HTMLElement>('[data-arrival-part="title-word"]')],
		facts: [...node.querySelectorAll<HTMLElement>('[data-arrival-part="fact"]')],
		findHouse: () => ({
			leader: node.querySelector<HTMLElement>('[data-arrival-part="house-leader"]'),
			label: node.querySelector<HTMLElement>('[data-arrival-part="house-label"]')
		}),
		crewRows: [...node.querySelectorAll<HTMLElement>('[data-arrival-part="crew-row"]')]
	};
}

function conditionsFor(node: HTMLElement, parts: ArrivalParts): ArrivalConditions {
	const city = node.querySelector<HTMLElement>('[data-arrival-part="city"]');
	const firstRow = parts.crewRows[0];
	return {
		cityBuildsNow:
			city !== null &&
			city.getBoundingClientRect().top < window.innerHeight + CITY_NEAR_PX &&
			supportsWebGL(),
		isCrewBelowFold: firstRow !== undefined && firstRow.getBoundingClientRect().top >= window.innerHeight
	};
}

/** How long the page's CSS has been holding the title unlit, in ms (0 if the browser didn't apply the hold). */
function holdElapsed(title: HTMLElement): number {
	const hold = title
		.getAnimations()
		.find((animation) => 'animationName' in animation && animation.animationName === HOLD_ANIMATION);
	const time = hold?.currentTime;
	return typeof time === 'number' ? time : 0;
}
