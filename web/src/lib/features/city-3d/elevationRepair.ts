/**
 * The free elevation tiles have broken pixels around Cebu: in the channel off Mandaue and the South Road, a few read
 * as a thousand metres deep with a couple of hundred metres of spike right beside them. Drawn as terrain, those
 * are pits and needles in the city. There's nothing that deep inside the map, so a reading like that marks the
 * spot, and everything close around it is put back to sea level.
 */

/** Nothing on this coast is really this far below the sea, in metres. */
const IMPOSSIBLE_DEPTH = -12;
/** How far around an impossible pixel its neighbours can't be trusted either, in pixels. */
const DISTRUST = 10;

/** A square tile's heights with the broken spots flattened and the sea at 0. */
export function repairedHeights(heights: Float32Array, size: number): Float32Array {
	const repaired = heights.map((height) => Math.max(0, height));
	for (let index = 0; index < heights.length; index++) {
		if (heights[index] > IMPOSSIBLE_DEPTH) {
			continue;
		}
		const column = index % size;
		const row = Math.floor(index / size);
		const left = Math.max(0, column - DISTRUST);
		const right = Math.min(size - 1, column + DISTRUST);
		for (let y = Math.max(0, row - DISTRUST); y <= Math.min(size - 1, row + DISTRUST); y++) {
			repaired.fill(0, y * size + left, y * size + right + 1);
		}
	}
	return repaired;
}
