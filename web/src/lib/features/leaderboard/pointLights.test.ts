import { describe, expect, it } from 'vitest';
import { MAX_POINT_LIGHTS, pointLightsFor } from './pointLights.ts';

describe('pointLightsFor', () => {
	it('draws one light per point while they fit', () => {
		expect(pointLightsFor(9)).toEqual({ shown: 9, extra: 0 });
	});

	it('draws nothing for nobody-has-scored-yet', () => {
		expect(pointLightsFor(0)).toEqual({ shown: 0, extra: 0 });
		expect(pointLightsFor(-3)).toEqual({ shown: 0, extra: 0 });
	});

	it('stops at the limit and counts the rest as extra', () => {
		expect(pointLightsFor(MAX_POINT_LIGHTS + 4)).toEqual({ shown: MAX_POINT_LIGHTS, extra: 4 });
		expect(pointLightsFor(12, 10)).toEqual({ shown: 10, extra: 2 });
	});
});
