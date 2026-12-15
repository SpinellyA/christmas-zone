import { describe, expect, it } from 'vitest';
import { CHARGE_MS, chargeAfter, isCharged } from './matchCharge.ts';

describe('the Secret Santa star charging', () => {
	it('goes from nothing to full, always upwards', () => {
		const steps = Array.from({ length: 11 }, (_, index) => chargeAfter((CHARGE_MS / 10) * index));

		expect(steps[0]).toBe(0);
		expect(steps[10]).toBe(1);
		steps.slice(1).forEach((charge, index) => expect(charge).toBeGreaterThan(steps[index]));
	});

	it('clamps odd timings instead of overshooting', () => {
		expect(chargeAfter(-200)).toBe(0);
		expect(chargeAfter(CHARGE_MS * 3)).toBe(1);
	});

	it('turns the card only once it is full', () => {
		expect(isCharged(CHARGE_MS - 1)).toBe(false);
		expect(isCharged(CHARGE_MS)).toBe(true);
	});
});
