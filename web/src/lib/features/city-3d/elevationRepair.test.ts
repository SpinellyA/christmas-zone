import { describe, expect, it } from 'vitest';
import { repairedHeights } from './elevationRepair.ts';

const SIZE = 64;
const tileWith = (changes: Record<number, number>, ground = 40) => {
	const heights = new Float32Array(SIZE * SIZE).fill(ground);
	Object.entries(changes).forEach(([index, height]) => (heights[Number(index)] = height));
	return heights;
};

describe('repairing the elevation tiles', () => {
	it('flattens an impossible pit and the spike beside it, and leaves the hills alone', () => {
		const pit = 30 * SIZE + 30;
		const repaired = repairedHeights(tileWith({ [pit]: -1132, [pit + 3]: 223 }), SIZE);

		expect(repaired[pit]).toBe(0);
		expect(repaired[pit + 3]).toBe(0);
		expect(repaired[5 * SIZE + 5]).toBe(40);
	});

	it('keeps real ground as it is, with the sea at 0', () => {
		const repaired = repairedHeights(tileWith({ 0: -3, 1: 976 }), SIZE);

		expect(repaired[0]).toBe(0);
		expect(repaired[1]).toBe(976);
	});

	it("doesn't wrap round to the other side of the tile at its edge", () => {
		const repaired = repairedHeights(tileWith({ [20 * SIZE]: -500 }), SIZE);

		expect(repaired[20 * SIZE + SIZE - 1]).toBe(40);
		expect(repaired[19 * SIZE + SIZE - 1]).toBe(40);
	});
});
