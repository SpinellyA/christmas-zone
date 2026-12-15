import { describe, expect, it } from 'vitest';
import { mercatorX, METRO_CEBU } from './cebuGeo.ts';
import { tilesOver, tileUrl } from './tileRange.ts';

describe('the tiles over the metro', () => {
	it('covers both sides of the tile edge that runs through Mandaue', () => {
		const columns = new Set(tilesOver(METRO_CEBU, 13).map((tile) => tile.x));
		const columnAt = (lng: number) => Math.floor(mercatorX(lng) * 2 ** 13);

		expect(columnAt(123.92)).not.toBe(columnAt(123.935));
		expect(columns).toContain(columnAt(123.92));
		expect(columns).toContain(columnAt(123.935));
		expect(tilesOver(METRO_CEBU, 13)).toHaveLength(36);
	});

	it('fills in a tile address', () => {
		expect(tileUrl('https://tiles.test/{z}/{x}/{y}.pbf', { z: 13, x: 6915, y: 3859 })).toBe('https://tiles.test/13/6915/3859.pbf');
	});
});
