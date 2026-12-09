import { describe, expect, it } from 'vitest';
import {
	DARK_CITY,
	HOLD_MS,
	holdLitFraction,
	holdProgress,
	isHoldComplete
} from './matchLightHold.ts';

describe('the Secret Santa hold', () => {
	it('starts with the city mostly dark and ends with every light on', () => {
		expect(holdLitFraction(0)).toBe(DARK_CITY);
		expect(holdLitFraction(HOLD_MS)).toBe(1);
	});

	it('only ever switches lights on while you keep holding', () => {
		const steps = Array.from({ length: 17 }, (_, index) => holdLitFraction((HOLD_MS / 16) * index));

		steps.slice(1).forEach((lit, index) => expect(lit).toBeGreaterThan(steps[index]));
	});

	it('starts slowly: halfway through the hold, less than half the city has come on', () => {
		const halfway = holdLitFraction(HOLD_MS / 2);

		expect(halfway - DARK_CITY).toBeLessThan((1 - DARK_CITY) / 2);
	});

	it('clamps odd timings instead of overshooting', () => {
		expect(holdLitFraction(-200)).toBe(DARK_CITY);
		expect(holdLitFraction(HOLD_MS * 3)).toBe(1);
		expect(holdProgress(HOLD_MS * 3)).toBe(1);
		expect(holdProgress(-1)).toBe(0);
	});

	it('reveals only once the full hold is done', () => {
		expect(isHoldComplete(HOLD_MS - 1)).toBe(false);
		expect(isHoldComplete(HOLD_MS)).toBe(true);
	});
});
