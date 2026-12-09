import type { Rgb } from './cityPalette.ts';

/**
 * Packs many buildings into one set of GPU buffers, so the whole fill city is a single draw call. Each building is
 * a box (four walls and a roof, no floor), turned to face its road, standing on the ground at its own elevation.
 * The buffers carry what the window shader needs to build and light it (cityMaterials.ts): its build rank, where
 * its walls start in the window atlas, and its tint. Plain numbers in, typed arrays out: no three.js here.
 */

/** One bay of windows across a wall, and one storey up it, in metres. */
export const WINDOW_BAY = 3.4;
export const STOREY = 3.3;

/** What kind of surface a vertex belongs to, for the shader. */
export const FACE_WALL = 0;
export const FACE_ROOF = 1;
/** The lit band round the top of a friend's tower. */
export const FACE_CROWN = 2;

export interface BoxSpec {
	readonly x: number;
	readonly y: number;
	/** The ground's height under it, in metres. */
	readonly base: number;
	readonly width: number;
	readonly depth: number;
	readonly height: number;
	readonly angle: number;
	readonly rank: number;
	readonly seed: number;
	readonly isOffice: boolean;
	/** Multiplies the window colours: white for the city, a friend's colour for their tower. */
	readonly tint: Rgb;
	/** Windows always on (a friend who's in), whatever the city's lit share. */
	readonly isAlwaysLit: boolean;
	/** Which friend's tower it is (for the highlight), or -1. */
	readonly slot: number;
	/** A lit band round the top, this many metres deep (0 for none). */
	readonly crown: number;
}

export interface BoxBuffers {
	readonly position: Float32Array;
	/** Per vertex: the distance along the wall in window bays, the face kind, and the wall's shade. */
	readonly face: Float32Array;
	/** Per vertex: the ground height, the build rank, the friend slot, and 1 when always lit. */
	readonly build: Float32Array;
	/** Per vertex: where the walls start in the atlas (columns, rows), office or home, and a seed. */
	readonly windows: Float32Array;
	readonly tint: Float32Array;
	readonly index: Uint32Array;
}

/** Walls facing the bright sea and the city's glow are a touch lighter, so the blocks have form. */
const GLOW_FROM = { x: 0.55, y: -0.83 };

export function packBoxes(boxes: readonly BoxSpec[]): BoxBuffers {
	const verticesPerBox = (box: BoxSpec) => (box.crown > 0 ? 36 : 20);
	const vertexCount = boxes.reduce((sum, box) => sum + verticesPerBox(box), 0);
	const position = new Float32Array(vertexCount * 3);
	const face = new Float32Array(vertexCount * 3);
	const build = new Float32Array(vertexCount * 4);
	const windows = new Float32Array(vertexCount * 4);
	const tint = new Float32Array(vertexCount * 3);
	const index = new Uint32Array((vertexCount / 4) * 6);
	let vertex = 0;
	let triangle = 0;

	const quad = (corners: readonly (readonly [number, number, number])[], u: readonly number[], kind: number, shade: number, box: BoxSpec, atlas: readonly [number, number]) => {
		for (let corner = 0; corner < 4; corner++) {
			const at = vertex + corner;
			position.set(corners[corner], at * 3);
			face.set([u[corner], kind, shade], at * 3);
			build.set([box.base, box.rank, box.slot, box.isAlwaysLit ? 1 : 0], at * 4);
			windows.set([atlas[0], atlas[1], box.isOffice ? 1 : 0, box.seed], at * 4);
			tint.set(box.tint, at * 3);
		}
		index.set([vertex, vertex + 1, vertex + 2, vertex, vertex + 2, vertex + 3], triangle);
		vertex += 4;
		triangle += 6;
	};

	for (const box of boxes) {
		const cos = Math.cos(box.angle);
		const sin = Math.sin(box.angle);
		const halfWidth = box.width / 2;
		const halfDepth = box.depth / 2;
		const corner = (along: number, across: number): readonly [number, number] => [
			box.x + along * cos - across * sin,
			box.y + along * sin + across * cos
		];
		const footprintGrown = (grow: number) => [
			corner(-halfWidth - grow, -halfDepth - grow),
			corner(halfWidth + grow, -halfDepth - grow),
			corner(halfWidth + grow, halfDepth + grow),
			corner(-halfWidth - grow, halfDepth + grow)
		];
		const footprint = footprintGrown(0);
		const atlas: [number, number] = [Math.floor(box.seed * 997) % 61, Math.floor(box.seed * 7919) % 61];
		const top = box.base + box.height;
		const walls = (bottom: number, ceiling: number, kind: number, grow = 0) => {
			const outline = footprintGrown(grow);
			let along = 0;
			for (let side = 0; side < 4; side++) {
				const [ax, ay] = outline[side];
				const [bx, by] = outline[(side + 1) % 4];
				const length = Math.hypot(bx - ax, by - ay);
				const outward = { x: (by - ay) / length, y: -(bx - ax) / length };
				const shade = 0.62 + 0.38 * Math.max(0, outward.x * GLOW_FROM.x + outward.y * GLOW_FROM.y);
				const end = along + length / WINDOW_BAY;
				quad(
					[
						[ax, ay, bottom],
						[bx, by, bottom],
						[bx, by, ceiling],
						[ax, ay, ceiling]
					],
					[along, end, end, along],
					kind,
					shade,
					box,
					atlas
				);
				along = Math.round(end);
			}
		};
		walls(box.base, top, FACE_WALL);
		quad(
			footprint.map(([x, y]) => [x, y, top] as const),
			[0, 0, 0, 0],
			FACE_ROOF,
			1,
			box,
			atlas
		);
		if (box.crown > 0) {
			walls(top - box.crown, top + 0.3, FACE_CROWN, 0.4);
		}
	}
	return { position, face, build, windows, tint, index };
}
