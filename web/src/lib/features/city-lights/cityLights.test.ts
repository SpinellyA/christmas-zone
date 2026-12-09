import { describe, expect, it } from 'vitest';
import { partySeed } from '#lib/features/party/partySeed.ts';
import { DAY, MINUTE } from '#lib/shared/time/duration.ts';
import { layoutCityLights } from './cityLightLayout.ts';
import {
	AFTER_LIT,
	cityLitFraction,
	DUSK_WINDOW,
	EVE_LIT,
	houseLightStateAt,
	MIN_LIT
} from './cityLitFraction.ts';
import { placeFriendLights } from './friendLights.ts';
import { shouldBlaze } from './houseBlaze.ts';
import { seededRandom } from './seededRandom.ts';

describe('seededRandom', () => {
	it('gives the same numbers for the same seed and different ones for another', () => {
		const first = seededRandom('busay');
		const again = seededRandom('busay');
		const other = seededRandom('lahug');
		const a = [first(), first(), first()];

		expect([again(), again(), again()]).toEqual(a);
		expect(other()).not.toBe(a[0]);
		expect(a.every((n) => n >= 0 && n < 1)).toBe(true);
	});
});

describe('layoutCityLights', () => {
	it('is the same city every time for the same seed, so prerendered HTML never changes', () => {
		expect(layoutCityLights({ seed: 'busay', count: 300 })).toEqual(
			layoutCityLights({ seed: 'busay', count: 300 })
		);
	});

	it('keeps every light inside the field with a rank to switch on by', () => {
		const lights = layoutCityLights({ seed: 'busay', count: 500 });

		expect(lights.length).toBeGreaterThanOrEqual(500);
		for (const light of lights) {
			expect(light.x).toBeGreaterThan(0);
			expect(light.x).toBeLessThan(1);
			expect(light.y).toBeGreaterThanOrEqual(0);
			expect(light.y).toBeLessThanOrEqual(1);
			expect(light.rank).toBeGreaterThanOrEqual(0);
			expect(light.rank).toBeLessThanOrEqual(1);
			expect(light.radius).toBeGreaterThan(0);
		}
	});

	it('only a few lights flicker, each slowly (2 to 6 seconds)', () => {
		const lights = layoutCityLights({ seed: 'busay', count: 800 });
		const flickering = lights.filter((light) => light.flicker !== null);

		expect(flickering.length).toBeGreaterThan(0);
		expect(flickering.length / lights.length).toBeLessThan(0.1);
		for (const light of flickering) {
			expect(light.flicker!.duration).toBeGreaterThanOrEqual(2);
			expect(light.flicker!.duration).toBeLessThanOrEqual(6);
		}
	});

	it('without the far shore, nothing sits up on the water line', () => {
		const lights = layoutCityLights({ seed: 'card', count: 120, withShore: false });

		expect(lights.every((light) => light.y > 0.2)).toBe(true);
	});

	it('mixes sodium, LED and the odd dim blue light', () => {
		const tones = new Set(layoutCityLights({ seed: 'busay', count: 400 }).map((l) => l.tone));

		expect(tones).toEqual(new Set(['sodium', 'led', 'blue']));
	});
});

describe('cityLitFraction', () => {
	const start = partySeed.startsAt;

	it('weeks out, only the minimum is lit', () => {
		expect(cityLitFraction(start - DUSK_WINDOW - 10 * DAY, partySeed)).toBe(MIN_LIT);
	});

	it('fills in as the countdown runs down: glittering a month out, dense on the night', () => {
		const monthOut = cityLitFraction(start - 30 * DAY, partySeed);
		const weekOut = cityLitFraction(start - 7 * DAY, partySeed);
		const tomorrow = cityLitFraction(start - DAY, partySeed);
		const lastMinute = cityLitFraction(start - MINUTE, partySeed);

		expect(monthOut).toBeGreaterThan(0.35);
		expect(monthOut).toBeLessThan(0.5);
		expect(weekOut).toBeGreaterThan(monthOut + 0.25);
		expect(tomorrow).toBeGreaterThan(weekOut);
		expect(tomorrow).toBeGreaterThan(0.8);
		expect(lastMinute).toBeLessThanOrEqual(EVE_LIT);
		expect(lastMinute).toBeGreaterThan(0.89);
	});

	it('saves the last of the city for the doors: it jumps to fully lit at 7 PM', () => {
		expect(cityLitFraction(start - MINUTE, partySeed)).toBeLessThan(0.95);
		expect(cityLitFraction(start, partySeed)).toBe(1);
	});

	it('is fully lit while the party is live, and dims after', () => {
		expect(cityLitFraction(start + MINUTE, partySeed)).toBe(1);
		expect(cityLitFraction(partySeed.endsAt + MINUTE, partySeed)).toBe(AFTER_LIT);
	});

	it('the house waits, blazes, then glows as embers', () => {
		expect(houseLightStateAt(start - MINUTE, partySeed)).toBe('waiting');
		expect(houseLightStateAt(start, partySeed)).toBe('blazing');
		expect(houseLightStateAt(partySeed.endsAt, partySeed)).toBe('embers');
	});
});

describe('shouldBlaze', () => {
	it('blazes only when you watch the doors open, not when jumping in time', () => {
		expect(shouldBlaze('Before', 'Live', false)).toBe(true);
		expect(shouldBlaze('Before', 'Live', true)).toBe(false);
		expect(shouldBlaze('Live', 'Live', false)).toBe(false);
		expect(shouldBlaze('Live', 'After', false)).toBe(false);
	});
});

describe('placeFriendLights', () => {
	const people = Array.from({ length: 12 }, (_, index) => ({
		slug: `friend-${index}`,
		label: `Friend ${index}`
	}));

	it('places everyone once, in the same spots every time', () => {
		const map = placeFriendLights(people, 'crew');

		expect(map.map((light) => light.slug)).toEqual(people.map((person) => person.slug));
		expect(placeFriendLights(people, 'crew')).toEqual(map);
	});

	it('keeps lights apart so the name labels have room', () => {
		const map = placeFriendLights(people, 'crew');

		for (const [index, light] of map.entries()) {
			for (const other of map.slice(index + 1)) {
				const tooClose = Math.abs(light.x - other.x) <= 0.07 && Math.abs(light.y - other.y) <= 0.12;
				expect(tooClose).toBe(false);
			}
		}
	});
});
