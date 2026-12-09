import { afterEach, describe, expect, it, vi } from 'vitest';
import { CityArrivalGate } from '#lib/features/city-3d/cityArrivalGate.ts';
import { ArrivalMemory } from './arrivalMemory.ts';
import {
	type ArrivalBeat,
	arrivalModeFor,
	crewRowStrike,
	planArrival,
	strikeSteps,
	titleStrikes,
	UNLIT_OPACITY
} from './arrivalPlan.ts';
import { canStartAfterHold, CSS_HOLD_MS, playDeadlineMs, SafetyReveal } from './arrivalSafety.ts';
import { type ArrivalParts, ArrivalTimeline } from './arrivalTimeline.ts';

/** "The", "Christmas", "Zone". */
const TITLE = [3, 9, 4];
const EVERYTHING = { cityBuildsNow: true, isCrewBelowFold: true };

function timeOf(beats: readonly ArrivalBeat[], kind: ArrivalBeat['kind']): number {
	const beat = beats.find((candidate) => candidate.kind === kind);
	if (!beat || typeof beat.at !== 'number') {
		throw new Error(`no timed ${kind} beat`);
	}
	return beat.at;
}

describe('arrival mode', () => {
	const firstVisit = { isBrowser: true, prefersReducedMotion: false, hasPlayed: false };

	it('plays on a first visit in a browser', () => {
		expect(arrivalModeFor(firstVisit)).toBe('play');
	});

	it('shows the final state with reduced motion, on a return in the same page load, and while prerendering', () => {
		expect(arrivalModeFor({ ...firstVisit, prefersReducedMotion: true })).toBe('still');
		expect(arrivalModeFor({ ...firstVisit, hasPlayed: true })).toBe('still');
		expect(arrivalModeFor({ ...firstVisit, isBrowser: false })).toBe('still');
	});
});

describe('play once', () => {
	it('remembers the arrival for the rest of the page load', () => {
		const memory = new ArrivalMemory();
		expect(memory.hasPlayed).toBe(false);
		memory.markPlayed();
		expect(memory.hasPlayed).toBe(true);
		expect(arrivalModeFor({ isBrowser: true, prefersReducedMotion: false, hasPlayed: memory.hasPlayed })).toBe(
			'still'
		);
	});
});

describe('strike steps', () => {
	it('a clean strike switches straight on', () => {
		expect(strikeSteps(1, false)).toEqual([{ at: 1.1, opacity: 1 }]);
	});

	it('a stutter strikes, drops, then holds steady, in that order', () => {
		const steps = strikeSteps(0, true);
		expect(steps.map((step) => step.opacity)).toEqual([1, 0.25, 1]);
		expect(steps.map((step) => step.at)).toEqual([...steps.map((step) => step.at)].sort((a, b) => a - b));
		expect(steps.at(-1)?.at).toBeCloseTo(0.24);
	});
});

describe('title strikes', () => {
	const strikes = titleStrikes(TITLE);

	it('strikes every letter of every word exactly once', () => {
		TITLE.forEach((length, word) => {
			const chars = strikes.filter((strike) => strike.word === word).map((strike) => strike.char);
			expect([...chars].sort((a, b) => a - b)).toEqual(Array.from({ length }, (_, char) => char));
		});
	});

	it('lights the words in reading order', () => {
		const firstLit = (word: number) =>
			Math.min(...strikes.filter((strike) => strike.word === word).map((strike) => strike.steps[0].at));
		expect(firstLit(0)).toBeLessThan(firstLit(1));
		expect(firstLit(1)).toBeLessThan(firstLit(2));
	});

	it('scatters the letters inside a word instead of sweeping left to right', () => {
		const christmas = strikes.filter((strike) => strike.word === 1).map((strike) => strike.char);
		expect(christmas).not.toEqual([...christmas].sort((a, b) => a - b));
	});

	it('stutters some letters, not all', () => {
		const stutters = strikes.filter((strike) => strike.steps.length > 1).length;
		expect(stutters).toBeGreaterThan(0);
		expect(stutters).toBeLessThan(strikes.length / 2);
	});

	it('is the same on every visit', () => {
		expect(titleStrikes(TITLE)).toEqual(strikes);
	});
});

describe('the arrival plan', () => {
	it('runs title, facts, city, house, crew, in that order', () => {
		const { beats } = planArrival(TITLE, EVERYTHING);
		expect(beats.map((beat) => beat.kind)).toEqual(['title', 'facts', 'city', 'house', 'crew']);
		expect(timeOf(beats, 'facts')).toBeLessThan(timeOf(beats, 'city'));
		expect(timeOf(beats, 'city')).toBeLessThan(timeOf(beats, 'house'));
	});

	it('hands over to the city the moment the last letter is steady', () => {
		const { beats } = planArrival(TITLE, EVERYTHING);
		const lastLetter = Math.max(...titleStrikes(TITLE).flatMap((strike) => strike.steps.map((step) => step.at)));
		expect(timeOf(beats, 'city')).toBeCloseTo(lastLetter);
	});

	it('reaches the city in about a second and is done well inside three', () => {
		const plan = planArrival(TITLE, EVERYTHING);
		expect(timeOf(plan.beats, 'city')).toBeGreaterThan(0.7);
		expect(timeOf(plan.beats, 'city')).toBeLessThan(1.4);
		expect(plan.endsAt).toBeGreaterThan(1.5);
		expect(plan.endsAt).toBeLessThan(3);
	});

	it('without WebGL (or with the city out of sight) skips the city beat and brings the House in sooner', () => {
		const withCity = planArrival(TITLE, EVERYTHING);
		const withoutCity = planArrival(TITLE, { ...EVERYTHING, cityBuildsNow: false });
		expect(withoutCity.beats.map((beat) => beat.kind)).toEqual(['title', 'facts', 'house', 'crew']);
		expect(timeOf(withoutCity.beats, 'house')).toBeLessThan(timeOf(withCity.beats, 'house'));
	});

	it('leaves the crew alone when they are already on screen, so nothing visible is hidden', () => {
		const { beats } = planArrival(TITLE, { ...EVERYTHING, isCrewBelowFold: false });
		expect(beats.some((beat) => beat.kind === 'crew')).toBe(false);
	});

	it('waits for the scroll before the crew strike on', () => {
		const crew = planArrival(TITLE, EVERYTHING).beats.find((beat) => beat.kind === 'crew');
		expect(crew?.at).toBe('on-enter');
	});
});

describe('crew rows', () => {
	it('stagger in order, then the stagger is capped', () => {
		const starts = [0, 1, 2, 6, 7, 20].map((position) => crewRowStrike(position).light[0].at);
		expect(starts[0]).toBeLessThan(starts[1]);
		expect(starts[1]).toBeLessThan(starts[2]);
		expect(starts[4]).toBe(starts[3]);
		expect(starts[5]).toBe(starts[3]);
	});

	it('name settles just after the light strikes', () => {
		const row = crewRowStrike(0);
		expect(row.textAt).toBeGreaterThan(0);
		expect(row.textAt).toBeLessThan(row.light.at(-1)!.at + 0.2);
	});
});

describe('city arrival gate', () => {
	it('holds until released, then tells every listener once', () => {
		const gate = new CityArrivalGate(true);
		const begin = vi.fn();
		gate.onRelease(begin);
		expect(gate.isHeld).toBe(true);
		expect(begin).not.toHaveBeenCalled();
		gate.release();
		gate.release();
		expect(gate.isHeld).toBe(false);
		expect(begin).toHaveBeenCalledTimes(1);
	});

	it('a city that starts after the release begins straight away', () => {
		const gate = new CityArrivalGate(true);
		gate.release();
		const begin = vi.fn();
		gate.onRelease(begin);
		expect(begin).toHaveBeenCalledTimes(1);
	});

	it('an open gate never holds the city', () => {
		const begin = vi.fn();
		new CityArrivalGate(false).onRelease(begin);
		expect(begin).toHaveBeenCalledTimes(1);
	});

	it('a city that unmounts stops listening', () => {
		const gate = new CityArrivalGate(true);
		const begin = vi.fn();
		const stop = gate.onRelease(begin);
		stop();
		gate.release();
		expect(begin).not.toHaveBeenCalled();
	});
});

describe('safety reveal', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('shows everything at the deadline, once', () => {
		vi.useFakeTimers();
		const reveal = vi.fn();
		const safety = new SafetyReveal(reveal, CSS_HOLD_MS);
		vi.advanceTimersByTime(CSS_HOLD_MS - 1);
		expect(reveal).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		expect(reveal).toHaveBeenCalledTimes(1);
		safety.revealNow();
		vi.advanceTimersByTime(10_000);
		expect(reveal).toHaveBeenCalledTimes(1);
	});

	it('moves its deadline when the timeline starts', () => {
		vi.useFakeTimers();
		const reveal = vi.fn();
		const safety = new SafetyReveal(reveal, CSS_HOLD_MS);
		vi.advanceTimersByTime(500);
		safety.reschedule(playDeadlineMs(2));
		vi.advanceTimersByTime(CSS_HOLD_MS);
		expect(reveal).not.toHaveBeenCalled();
		vi.advanceTimersByTime(playDeadlineMs(2));
		expect(reveal).toHaveBeenCalledTimes(1);
	});

	it('stands down when the arrival finishes on its own', () => {
		vi.useFakeTimers();
		const reveal = vi.fn();
		const safety = new SafetyReveal(reveal, 100);
		safety.cancel();
		safety.reschedule(100);
		vi.advanceTimersByTime(1000);
		expect(reveal).not.toHaveBeenCalled();
		expect(safety.isDone).toBe(true);
	});

	it('gives the timeline its planned length plus a grace period', () => {
		expect(playDeadlineMs(2.1)).toBeGreaterThan(2100);
		expect(playDeadlineMs(2.1)).toBeLessThan(4000);
	});

	it('only lets the timeline start while the CSS hold still has a margin left', () => {
		expect(canStartAfterHold(0)).toBe(true);
		expect(canStartAfterHold(1500)).toBe(true);
		expect(canStartAfterHold(CSS_HOLD_MS - 100)).toBe(false);
		expect(canStartAfterHold(CSS_HOLD_MS + 500)).toBe(false);
	});
});

describe('arrival timeline (GSAP mocked)', () => {
	interface Scheduled {
		kind: 'set' | 'call' | 'fromTo';
		at: number;
		target?: unknown;
		vars?: Record<string, unknown>;
		run?: () => void;
	}

	function fakeElement(text = '') {
		const attributes = new Map<string, string>();
		return {
			textContent: text,
			getAttribute: (name: string) => attributes.get(name) ?? null,
			setAttribute: (name: string, value: string) => attributes.set(name, value),
			removeAttribute: (name: string) => attributes.delete(name),
			attributes
		};
	}

	function setUp() {
		const scheduled: Scheduled[] = [];
		const immediate: { target: unknown; vars: Record<string, unknown> }[] = [];
		const tweens: { target: unknown; to: Record<string, unknown> }[] = [];
		const timeline = {
			set: (target: unknown, vars: Record<string, unknown>, at: number) => {
				scheduled.push({ kind: 'set', target, vars, at });
				return timeline;
			},
			call: (run: () => void, _args: unknown[], at: number) => {
				scheduled.push({ kind: 'call', run, at });
				return timeline;
			},
			fromTo: (target: unknown, _from: unknown, vars: Record<string, unknown>, at: number) => {
				scheduled.push({ kind: 'fromTo', target, vars, at });
				return timeline;
			},
			play: vi.fn(),
			kill: vi.fn()
		};
		const gsap = {
			timeline: () => timeline,
			set: (target: unknown, vars: Record<string, unknown>) => immediate.push({ target, vars }),
			fromTo: (target: unknown, _from: unknown, to: Record<string, unknown>) => {
				tweens.push({ target, to });
				return { kill: vi.fn() };
			}
		};
		const reverts: ReturnType<typeof vi.fn>[] = [];
		const SplitText = {
			create: (word: { textContent: string }) => {
				const revert = vi.fn();
				reverts.push(revert);
				return { chars: [...word.textContent].map((char) => ({ char })), revert };
			}
		};
		const title = fakeElement('TheChristmasZone');
		const words = ['The', 'Christmas', 'Zone'].map((word) => fakeElement(word));
		const house = { leader: { part: 'leader' }, label: { part: 'label' } };
		const parts = {
			title,
			titleWords: words,
			facts: [{ fact: 'date' }, { fact: 'actions' }, { fact: 'clock' }],
			findHouse: () => house,
			crewRows: []
		} as unknown as ArrivalParts;
		const hooks = { releaseCity: vi.fn(), onHouseShown: vi.fn(), onComplete: vi.fn() };
		const plan = planArrival(TITLE, { cityBuildsNow: true, isCrewBelowFold: false });
		const arrival = new ArrivalTimeline(
			gsap as never,
			SplitText as never,
			parts,
			plan,
			hooks
		);
		return { arrival, scheduled, immediate, tweens, reverts, title, words, hooks, timeline };
	}

	it('sets the letters unlit in the same frame it starts, and names the heading by its full text', () => {
		const { arrival, immediate, title, words, timeline } = setUp();
		arrival.play();
		const unlit = immediate.find((entry) => entry.vars.opacity === UNLIT_OPACITY);
		expect((unlit?.target as unknown[]).length).toBe(16);
		expect(title.getAttribute('aria-label')).toBe('TheChristmasZone');
		expect(words.every((word) => word.getAttribute('aria-hidden') === 'true')).toBe(true);
		expect(timeline.play).toHaveBeenCalledWith(0);
	});

	it('schedules the letters, then the city, then the House', () => {
		const { arrival, scheduled } = setUp();
		arrival.play();
		const lastLetter = Math.max(...scheduled.filter((entry) => entry.kind === 'set').map((entry) => entry.at));
		const calls = scheduled.filter((entry) => entry.kind === 'call').sort((a, b) => a.at - b.at);
		// Restore the split text, release the city, show the House.
		expect(calls).toHaveLength(3);
		expect(calls[1].at).toBeGreaterThanOrEqual(lastLetter);
		expect(calls[2].at).toBeGreaterThan(calls[1].at);
		expect(scheduled.find((entry) => entry.kind === 'fromTo')?.vars?.stagger).toBeGreaterThan(0);
	});

	it('hands over to the city and draws the House leader at their beats', () => {
		const { arrival, scheduled, hooks, tweens } = setUp();
		arrival.play();
		scheduled
			.filter((entry) => entry.kind === 'call')
			.sort((a, b) => a.at - b.at)
			.forEach((entry) => entry.run?.());
		expect(hooks.releaseCity).toHaveBeenCalledTimes(1);
		expect(hooks.onHouseShown).toHaveBeenCalledTimes(1);
		expect(tweens.map((tween) => tween.target)).toEqual([{ part: 'leader' }, { part: 'label' }]);
		expect(tweens[0].to.scaleY).toBe(1);
	});

	it('finishing early reverts the split text, restores the heading and releases the city', () => {
		const { arrival, reverts, title, words, hooks, timeline } = setUp();
		arrival.play();
		arrival.finish();
		expect(reverts.every((revert) => revert.mock.calls.length === 1)).toBe(true);
		expect(title.getAttribute('aria-label')).toBeNull();
		expect(words.some((word) => word.getAttribute('aria-hidden') !== null)).toBe(false);
		expect(timeline.kill).toHaveBeenCalled();
		expect(hooks.releaseCity).toHaveBeenCalled();
		arrival.finish();
		expect(reverts.every((revert) => revert.mock.calls.length === 1)).toBe(true);
	});
});
