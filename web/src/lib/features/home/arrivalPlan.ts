/**
 * The landing page's arrival, as a plan: which beats play and when, in seconds from the start.
 * 1. The title strikes on like a road sign at night: each letter switches on (strike, stutter, steady), word by word.
 * 2. The date line, the actions and the countdown settle in a few pixels while the last letters strike.
 * 3. The 3D city starts building the moment the title is lit (it runs its own GPU build from there).
 * 4. The TCZ House's leader draws up from its light, then its label settles.
 * 5. The crew list's rows strike on when they first scroll into view.
 * Pure: no DOM and no GSAP, so the ordering and the branches can be tested.
 */

/** Whether the arrival plays, or the page just shows its final state. */
export type ArrivalMode = 'play' | 'still';

export interface ArrivalEnvironment {
	/** False while prerendering. */
	readonly isBrowser: boolean;
	readonly prefersReducedMotion: boolean;
	/** The arrival already played in this page load (the visitor came back with a client-side navigation). */
	readonly hasPlayed: boolean;
}

/** What the page looks like when the arrival is about to start. */
export interface ArrivalConditions {
	/** The 3D city will build now: WebGL is there and the stage is in or near the first view. */
	readonly cityBuildsNow: boolean;
	/** The crew list starts below the fold, so its rows can be held back until they scroll in. */
	readonly isCrewBelowFold: boolean;
}

/** One opacity step of a letter or light switching on. */
export interface LightStep {
	readonly at: number;
	readonly opacity: number;
}

/** One letter of the title switching on. */
export interface CharStrike {
	readonly word: number;
	readonly char: number;
	readonly steps: readonly LightStep[];
}

export type ArrivalBeat =
	| { readonly kind: 'title'; readonly at: number; readonly strikes: readonly CharStrike[] }
	| { readonly kind: 'facts'; readonly at: number }
	| { readonly kind: 'city'; readonly at: number }
	| { readonly kind: 'house'; readonly at: number }
	| { readonly kind: 'crew'; readonly at: 'on-enter' };

export interface ArrivalPlan {
	readonly beats: readonly ArrivalBeat[];
	/** When the last timed beat has finished, in seconds. The crew rows wait for the scroll, so they don't count. */
	readonly endsAt: number;
}

/** A switched-off light stays faintly visible (the Light-Off Rule), so the unlit title reads as an unlit sign. */
export const UNLIT_OPACITY = 0.1;
/** The dip of a stutter: the light catches, drops, then holds. */
const STUTTER_OPACITY = 0.25;
/** One letter's switch-on: lit at 20%, dropped at 34%, steady from 48%, the same steps as the city's lights. */
const CHAR_STRIKE_SECONDS = 0.5;
const STRIKE_STEPS = [0.2, 0.34, 0.48] as const;

/** When each word of the title starts switching on, and how far apart its letters strike. */
const WORD_STARTS = [0.15, 0.36, 0.62] as const;
const CHAR_GAP = 0.045;
const WORD_SPREAD_MAX = 0.32;

/** The facts start settling before the last letters are steady, so the two beats overlap. */
const FACTS_LEAD = 0.25;
/** The house's leader waits for the house to stand in the city; without the city build it follows the title. */
const HOUSE_AFTER_CITY = 0.45;
const HOUSE_AFTER_TITLE = 0.1;
/** The leader drawing up, then the label settling. */
export const LEADER_SECONDS = 0.35;
export const LABEL_SECONDS = 0.3;
export const LABEL_DELAY = 0.22;
/** The facts' settle. */
export const SETTLE_SECONDS = 0.45;
export const SETTLE_STAGGER = 0.08;
export const FACT_COUNT = 3;

export function arrivalModeFor(environment: ArrivalEnvironment): ArrivalMode {
	if (!environment.isBrowser || environment.prefersReducedMotion || environment.hasPlayed) {
		return 'still';
	}
	return 'play';
}

/** The opacity steps of one light switching on at `at`: a clean strike, or a strike with a stutter. */
export function strikeSteps(at: number, stutters: boolean, seconds = CHAR_STRIKE_SECONDS): readonly LightStep[] {
	const [lit, dropped, steady] = STRIKE_STEPS;
	if (!stutters) {
		return [{ at: at + lit * seconds, opacity: 1 }];
	}
	return [
		{ at: at + lit * seconds, opacity: 1 },
		{ at: at + dropped * seconds, opacity: STUTTER_OPACITY },
		{ at: at + steady * seconds, opacity: 1 }
	];
}

/**
 * Every letter's switch-on. Within a word the letters strike in a scattered order, like a sign's tubes catching,
 * rather than sweeping left to right; about a third of them stutter.
 */
export function titleStrikes(wordLengths: readonly number[]): readonly CharStrike[] {
	return wordLengths.flatMap((length, word) => {
		const start = WORD_STARTS[Math.min(word, WORD_STARTS.length - 1)] + Math.max(0, word - 2) * 0.2;
		const gap = length > 1 ? Math.min(CHAR_GAP, WORD_SPREAD_MAX / (length - 1)) : 0;
		return scatteredOrder(length, word).map((char, rank) => ({
			word,
			char,
			steps: strikeSteps(start + rank * gap, scatter(word * 31 + char) > 0.62)
		}));
	});
}

/** The whole arrival for a title whose words have these many letters. */
export function planArrival(wordLengths: readonly number[], conditions: ArrivalConditions): ArrivalPlan {
	const strikes = titleStrikes(wordLengths);
	const titleEnd = Math.max(0, ...strikes.flatMap((strike) => strike.steps.map((step) => step.at)));
	const factsAt = Math.max(0, titleEnd - FACTS_LEAD);
	const factsEnd = factsAt + SETTLE_SECONDS + SETTLE_STAGGER * (FACT_COUNT - 1);
	const houseAt = titleEnd + (conditions.cityBuildsNow ? HOUSE_AFTER_CITY : HOUSE_AFTER_TITLE);
	const houseEnd = houseAt + LABEL_DELAY + LABEL_SECONDS;

	const beats: ArrivalBeat[] = [
		{ kind: 'title', at: 0, strikes },
		{ kind: 'facts', at: factsAt }
	];
	if (conditions.cityBuildsNow) {
		beats.push({ kind: 'city', at: titleEnd });
	}
	beats.push({ kind: 'house', at: houseAt });
	if (conditions.isCrewBelowFold) {
		beats.push({ kind: 'crew', at: 'on-enter' });
	}
	return { beats, endsAt: Math.max(factsEnd, houseEnd) };
}

/** How unlit a crew member's light sits before their row strikes on. */
export const CREW_UNLIT_OPACITY = 0.15;
const CREW_ROW_GAP = 0.06;
const CREW_STAGGER_MAX = 0.36;
const CREW_TEXT_LAG = 0.08;

/**
 * The switch-on of the `position`-th row in a batch of crew rows that scrolled in together: the person's light
 * strikes (every third one stutters), then their name settles. The stagger is capped, so a long batch never drags.
 */
export function crewRowStrike(position: number): { readonly light: readonly LightStep[]; readonly textAt: number } {
	const at = Math.min(position * CREW_ROW_GAP, CREW_STAGGER_MAX);
	return { light: strikeSteps(at, position % 3 === 1), textAt: at + CREW_TEXT_LAG };
}

/** The letters of one word in their switch-on order: a fixed shuffle, the same on every visit. */
function scatteredOrder(length: number, word: number): number[] {
	return Array.from({ length }, (_, char) => char).sort(
		(a, b) => scatter(word * 31 + a + 7) - scatter(word * 31 + b + 7)
	);
}

/** A repeatable value in [0, 1) for a whole number: the same golden-ratio scatter the city uses. */
function scatter(n: number): number {
	return (n * 0.618034 + 0.137) % 1;
}
