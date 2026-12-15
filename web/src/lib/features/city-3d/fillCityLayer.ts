import type { CustomLayerInterface, CustomRenderMethodInput, Map as MapLibreMap } from 'maplibre-gl';
import {
	BufferAttribute,
	BufferGeometry,
	Camera,
	Color,
	LineBasicMaterial,
	LineSegments,
	Matrix4,
	Mesh,
	Points,
	Scene,
	Vector3,
	Vector4,
	WebGLRenderer
} from 'three';
import { packBoxes, type BoxSpec } from './boxGeometry.ts';
import { LOCAL_FRAME } from './cebuGeo.ts';
import { cityUniforms, createGlowMaterial, createWallMaterial, type CityUniforms } from './cityMaterials.ts';
import type { CityTransition } from './cityState.ts';
import type { CrewSpecs, GlowSpec } from './citySpecs.ts';
import { cityTween, type CityTween, type TweenTargets } from './cityTween.ts';

/** How often the settled city is drawn again for its breathing stars. */
const BREATH_FRAME_MS = 66;

/**
 * The city on the real map: a MapLibre custom layer that draws with three.js into the map's own WebGL context, in
 * the same depth as the terrain and OSM's buildings. It holds the fill buildings, the friends' towers and the TCZ
 * House, and plays the build: towers rise and windows switch on as the built and lit shares move.
 * It draws only when MapLibre does: every frame while something is moving, and a few times a second otherwise, just
 * enough for the stars to breathe. Off-screen or in a hidden tab it asks for nothing.
 */
export class FillCityLayer implements CustomLayerInterface {
	readonly id = 'tcz-city';
	readonly type = 'custom';
	readonly renderingMode = '3d';
	readonly uniforms: CityUniforms = cityUniforms();
	#map: MapLibreMap | null = null;
	#renderer: WebGLRenderer | null = null;
	readonly #scene = new Scene();
	readonly #camera = new Camera();
	readonly #model = new Matrix4()
		.makeTranslation(LOCAL_FRAME.originX, LOCAL_FRAME.originY, 0)
		.scale(new Vector3(LOCAL_FRAME.unitsPerMetre, -LOCAL_FRAME.unitsPerMetre, LOCAL_FRAME.unitsPerMetre));
	readonly #toScreen = new Matrix4();
	readonly #wallMaterial = createWallMaterial(this.uniforms);
	readonly #glowMaterial = createGlowMaterial(this.uniforms);
	#fill: Mesh | null = null;
	#crew: Mesh | null = null;
	#crewGlows: Points | null = null;
	#house: Mesh | null = null;
	#houseGlows: Points | null = null;
	#scaffolds: LineSegments[] = [];
	#tween: CityTween | null = null;
	#isVisible = true;
	#hasDrawn = false;
	#breath: ReturnType<typeof setInterval> | undefined;
	readonly #onFirstDraw: () => void;
	readonly #onFrame: () => void;
	readonly #startedAt = performance.now();

	constructor(callbacks: { onFirstDraw: () => void; onFrame: () => void }) {
		this.#onFirstDraw = callbacks.onFirstDraw;
		this.#onFrame = callbacks.onFrame;
	}

	onAdd(map: MapLibreMap, gl: WebGLRenderingContext | WebGL2RenderingContext): void {
		this.#map = map;
		this.#renderer = new WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
		this.#renderer.autoClear = false;
		this.#breath = setInterval(() => this.#hasDrawn && this.#repaint(), BREATH_FRAME_MS);
	}

	onRemove(): void {
		clearInterval(this.#breath);
		for (const object of [this.#fill, this.#crew, this.#crewGlows, this.#house, this.#houseGlows, ...this.#scaffolds]) {
			object?.geometry.dispose();
		}
		this.#scaffolds.forEach((line) => (line.material as LineBasicMaterial).dispose());
		this.#wallMaterial.dispose();
		this.#glowMaterial.dispose();
		this.#renderer?.dispose();
		this.#renderer = null;
		this.#map = null;
	}

	setFill(boxes: readonly BoxSpec[]): void {
		this.#fill = this.#replace(this.#fill, new Mesh(wallGeometry(boxes), this.#wallMaterial));
		this.#repaint();
	}

	setCrew(specs: CrewSpecs): void {
		this.#crew = this.#replace(this.#crew, new Mesh(wallGeometry(specs.boxes), this.#wallMaterial));
		this.#crewGlows = this.#replace(this.#crewGlows, new Points(glowGeometry(specs.glows), this.#glowMaterial));
		this.#scaffolds.forEach((line) => {
			this.#scene.remove(line);
			line.geometry.dispose();
			(line.material as LineBasicMaterial).dispose();
		});
		this.#scaffolds = specs.scaffolds.map(({ color, lines }) => {
			const geometry = new BufferGeometry();
			geometry.setAttribute('position', new BufferAttribute(lines, 3));
			const line = new LineSegments(
				geometry,
				new LineBasicMaterial({ color: new Color(...color), transparent: true, opacity: 0.55, depthWrite: false })
			);
			line.frustumCulled = false;
			this.#scene.add(line);
			return line;
		});
		this.#repaint();
	}

	setHouse(box: BoxSpec, glows: readonly GlowSpec[]): void {
		this.#house = this.#replace(this.#house, new Mesh(wallGeometry([box]), this.#wallMaterial));
		this.#houseGlows = this.#replace(this.#houseGlows, new Points(glowGeometry(glows), this.#glowMaterial));
		this.#repaint();
	}

	/** Moves the city to a new built and lit share (and House state), animated the way `transition` asks. */
	animateTo(targets: TweenTargets, transition: CityTransition): void {
		this.#tween = cityTween(this.#current(), targets, transition, this.#seconds());
		this.#repaint();
	}

	setHighlight(slot: number): void {
		this.uniforms.uHighlight.value = slot;
		this.#repaint();
	}

	/** Off-screen or in a hidden tab, no more frames are asked for. */
	setVisible(isVisible: boolean): void {
		this.#isVisible = isVisible;
		this.#repaint();
	}

	/** Where a point of the local plane (metres; z up) lands in the view, in CSS pixels, or null behind the camera. */
	project(x: number, y: number, z: number): { x: number; y: number; depth: number } | null {
		const canvas = this.#map?.getCanvas();
		if (!canvas) {
			return null;
		}
		const clip = new Vector4(x, y, z, 1).applyMatrix4(this.#toScreen);
		if (clip.w <= 0) {
			return null;
		}
		return {
			x: ((clip.x / clip.w + 1) / 2) * canvas.clientWidth,
			y: ((1 - clip.y / clip.w) / 2) * canvas.clientHeight,
			depth: clip.w
		};
	}

	render(_gl: WebGLRenderingContext | WebGL2RenderingContext, options: CustomRenderMethodInput): void {
		const renderer = this.#renderer;
		const map = this.#map;
		if (!renderer || !map) {
			return;
		}
		this.#toScreen.fromArray(options.defaultProjectionData.mainMatrix as unknown as number[]).multiply(this.#model);
		this.#camera.projectionMatrix.copy(this.#toScreen);
		const now = this.#seconds();
		const isMoving = this.#tween?.isMovingAt(now) ?? false;
		if (this.#tween) {
			const values = this.#tween.valuesAt(now);
			this.uniforms.uBuilt.value = values.built;
			this.uniforms.uLit.value = values.lit;
			this.uniforms.uHouseGlow.value = values.houseGlow;
			this.uniforms.uNeighbours.value = values.neighbours;
		}
		this.uniforms.uTime.value = now;
		this.uniforms.uSweeping.value = isMoving ? 1 : 0;
		const canvas = map.getCanvas();
		this.uniforms.uViewportHeight.value = canvas.height;
		this.uniforms.uPixelRatio.value = canvas.height / Math.max(1, canvas.clientHeight);
		renderer.resetState();
		renderer.render(this.#scene, this.#camera);
		if (!this.#hasDrawn && this.#fill) {
			this.#hasDrawn = true;
			this.#onFirstDraw();
		}
		this.#onFrame();
		if (isMoving && this.#isVisible) {
			map.triggerRepaint();
		}
	}

	#current(): TweenTargets {
		return {
			built: this.uniforms.uBuilt.value,
			lit: this.uniforms.uLit.value,
			houseGlow: this.uniforms.uHouseGlow.value,
			neighbours: this.uniforms.uNeighbours.value
		};
	}

	#seconds(): number {
		return (performance.now() - this.#startedAt) / 1000;
	}

	#repaint(): void {
		if (this.#isVisible) {
			this.#map?.triggerRepaint();
		}
	}

	#replace<T extends Mesh | Points>(previous: T | null, next: T): T {
		if (previous) {
			this.#scene.remove(previous);
			previous.geometry.dispose();
		}
		next.frustumCulled = false;
		this.#scene.add(next);
		return next;
	}
}

function wallGeometry(boxes: readonly BoxSpec[]): BufferGeometry {
	const buffers = packBoxes(boxes);
	const geometry = new BufferGeometry();
	geometry.setAttribute('position', new BufferAttribute(buffers.position, 3));
	geometry.setAttribute('aFace', new BufferAttribute(buffers.face, 3));
	geometry.setAttribute('aBuild', new BufferAttribute(buffers.build, 4));
	geometry.setAttribute('aWindows', new BufferAttribute(buffers.windows, 4));
	geometry.setAttribute('aTint', new BufferAttribute(buffers.tint, 3));
	geometry.setIndex(new BufferAttribute(buffers.index, 1));
	return geometry;
}

function glowGeometry(glows: readonly GlowSpec[]): BufferGeometry {
	const geometry = new BufferGeometry();
	geometry.setAttribute('position', new BufferAttribute(new Float32Array(glows.flatMap((glow) => [glow.x, glow.y, glow.z])), 3));
	geometry.setAttribute(
		'aGlow',
		new BufferAttribute(new Float32Array(glows.flatMap((glow) => [...glow.color, glow.size])), 4)
	);
	geometry.setAttribute(
		'aBuild',
		new BufferAttribute(new Float32Array(glows.flatMap((glow) => [glow.base, glow.rank, glow.slot, glow.kind])), 4)
	);
	return geometry;
}
