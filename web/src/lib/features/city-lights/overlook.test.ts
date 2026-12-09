import { describe, expect, it } from 'vitest';
import { HOUSE_ON_RIDGE, isBehindRidge, ridgeLinePath, ridgeYAt } from './busayRidge.ts';
import { houseClusterDots } from './houseCluster.ts';
import { layoutOverlook } from './overlookLayout.ts';

describe('layoutOverlook', () => {
	const lights = layoutOverlook({ seed: 'busay-overlook', count: 340 });

	it('is the same view every time for the same seed, so prerendered HTML never changes', () => {
		expect(layoutOverlook({ seed: 'busay-overlook', count: 340 })).toEqual(lights);
	});

	it('stays lean: about 60% more lights than the city body, not hundreds more', () => {
		expect(lights.length).toBeGreaterThan(340);
		expect(lights.length).toBeLessThan(340 * 1.8);
	});

	it('gets smaller and denser toward the horizon', () => {
		const top = lights.filter((light) => light.y > 0.14 && light.y < 0.4);
		const bottom = lights.filter((light) => light.y >= 0.74);
		const average = (group: typeof lights) =>
			group.reduce((sum, light) => sum + light.radius, 0) / group.length;

		expect(top.length / 0.26).toBeGreaterThan(bottom.length / 0.26);
		expect(average(top)).toBeLessThan(average(bottom));
		expect(lights.filter((light) => light.distance === 'far').every((l) => l.y < 0.4)).toBe(true);
	});

	it('leaves the channel dark between the far shore and the waterfront', () => {
		const inChannel = lights.filter((light) => light.y > 0.06 && light.y < 0.12);

		// Only the bridge and a ship or two.
		expect(inChannel.length).toBeLessThan(14);
	});

	it('has sodium streets converging on the waterfront', () => {
		const sodium = lights.filter((light) => light.tone === 'sodium');

		expect(sodium.length).toBeGreaterThan(lights.length * 0.3);
	});

	it('hides whatever lies behind the Busay hill', () => {
		expect(lights.some((light) => isBehindRidge(light.x, light.y))).toBe(false);
	});

	it('keeps clearings dark so labels read cleanly', () => {
		const clearing = { left: 0.15, right: 0.3, top: 0.2, bottom: 0.5 };
		const cleared = layoutOverlook({ seed: 'busay-overlook', count: 340, clearings: [clearing] });
		const inside = cleared.filter(
			(light) =>
				light.x >= clearing.left &&
				light.x <= clearing.right &&
				light.y >= clearing.top &&
				light.y <= clearing.bottom
		);

		expect(inside).toHaveLength(0);
	});
});

describe('the Busay ridge', () => {
	it('rises on the left and drops out of view to the right', () => {
		expect(ridgeYAt(0)).toBeGreaterThan(ridgeYAt(0.16)!);
		expect(ridgeYAt(0.5)).toBeGreaterThan(ridgeYAt(0.16)!);
		expect(ridgeYAt(0.8)).toBeNull();
	});

	it('the house sits on its crest, not behind it', () => {
		expect(isBehindRidge(HOUSE_ON_RIDGE.x, HOUSE_ON_RIDGE.y)).toBe(false);
		expect(Math.abs(ridgeYAt(HOUSE_ON_RIDGE.x)! - HOUSE_ON_RIDGE.y)).toBeLessThan(0.02);
	});

	it('draws as a path in a 100 x 100 box', () => {
		expect(ridgeLinePath()).toMatch(/^M0 69 L/);
	});
});

describe('houseClusterDots', () => {
	it('gives the house the same neighbours every time, clear of the light and below the leader', () => {
		const dots = houseClusterDots();

		expect(houseClusterDots()).toEqual(dots);
		expect(dots.length).toBeGreaterThanOrEqual(10);
		for (const dot of dots) {
			expect(Math.hypot(dot.dx, dot.dy)).toBeGreaterThanOrEqual(12);
			expect(dot.dy).toBeGreaterThan(0);
		}
		expect(dots.some((dot) => dot.staysLate)).toBe(true);
	});
});
