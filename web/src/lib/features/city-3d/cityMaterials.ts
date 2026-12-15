import {
	AdditiveBlending,
	CanvasTexture,
	Color,
	LinearFilter,
	RepeatWrapping,
	ShaderMaterial,
	type IUniform
} from 'three';
import { FACE_CROWN, FACE_ROOF, STOREY } from './boxGeometry.ts';
import { RISING_BAND } from './cityBuild.ts';
import { cityPalette } from './cityPalette.ts';
import { ATLAS_COLUMNS, ATLAS_ROWS, drawWindowAtlas } from './windowAtlas.ts';

/**
 * The city's two materials. The walls: black blocks that rise storey by storey with the build, their windows from
 * the lit-window atlas, each pane switching on (with a strike and a stutter) as the lit share sweeps past it. And
 * the glows: stars for the lights that may glow (a friend's crown, the TCZ House), added on top. Structure
 * itself never glows (the Lights-Glow rule).
 */

/** The uniforms both materials share, so one change moves the whole city. */
export interface CityUniforms {
	readonly uBuilt: IUniform<number>;
	readonly uLit: IUniform<number>;
	readonly uTime: IUniform<number>;
	/** 1 while the lit share is sweeping (panes stutter as it passes), 0 once it has settled. */
	readonly uSweeping: IUniform<number>;
	/** The highlighted friend's slot, or -1. */
	readonly uHighlight: IUniform<number>;
	/** How big the House's glow is: waiting, blazing or embers. */
	readonly uHouseGlow: IUniform<number>;
	/** The House's neighbours, lit while it blazes. */
	readonly uNeighbours: IUniform<number>;
	readonly uViewportHeight: IUniform<number>;
	/** Device pixels per CSS pixel, so the stars keep their size on sharp screens. */
	readonly uPixelRatio: IUniform<number>;
}

export function cityUniforms(): CityUniforms {
	return {
		uBuilt: { value: 0 },
		uLit: { value: 0 },
		uTime: { value: 0 },
		uSweeping: { value: 0 },
		uHighlight: { value: -1 },
		uHouseGlow: { value: 1 },
		uNeighbours: { value: 0 },
		uViewportHeight: { value: 1 },
		uPixelRatio: { value: 1 }
	};
}

/** The share of panes lit when the city is fully on. */
const WINDOWS_LIT_AT_MOST = 0.62;

const BUILD_GLSL = /* glsl */ `
	uniform float uBuilt;
	uniform float uHighlight;
	float riseAt(float rank) {
		return clamp(1.0 + (uBuilt - rank) / ${RISING_BAND.toFixed(3)}, 0.0, 1.0);
	}
	float isHighlighted(float slot) {
		return slot >= 0.0 && abs(slot - uHighlight) < 0.5 ? 1.0 : 0.0;
	}
`;

const WALL_VERTEX = /* glsl */ `
	attribute vec3 aFace;
	attribute vec4 aBuild;
	attribute vec4 aWindows;
	attribute vec3 aTint;
	${BUILD_GLSL}
	varying vec2 vCell;
	varying float vKind;
	varying float vShade;
	varying float vFinished;
	varying vec4 vWindows;
	varying vec3 vTint;
	varying float vAlwaysLit;
	varying float vHighlight;
	void main() {
		float rise = riseAt(aBuild.y);
		float highlight = isHighlighted(aBuild.z);
		vec3 lifted = position;
		float above = lifted.z - aBuild.x;
		// A highlighted tower stands a storey taller: lifted toward the label.
		lifted.z = aBuild.x + above * rise * (1.0 + 0.06 * highlight);
		vCell = vec2(aFace.x, (lifted.z - aBuild.x) / ${STOREY.toFixed(2)});
		vKind = aFace.y;
		vShade = aFace.z;
		vFinished = step(0.999, rise);
		vWindows = aWindows;
		vTint = aTint;
		vAlwaysLit = aBuild.w;
		vHighlight = highlight;
		gl_Position = projectionMatrix * modelViewMatrix * vec4(lifted, 1.0);
	}
`;

const WALL_FRAGMENT = /* glsl */ `
	uniform sampler2D uHomeAtlas;
	uniform sampler2D uOfficeAtlas;
	uniform float uLit;
	uniform float uTime;
	uniform float uSweeping;
	uniform vec3 uFacade;
	uniform vec3 uRoof;
	uniform vec3 uGlass;
	varying vec2 vCell;
	varying float vKind;
	varying float vShade;
	varying float vFinished;
	varying vec4 vWindows;
	varying vec3 vTint;
	varying float vAlwaysLit;
	varying float vHighlight;
	float hash(vec2 p) {
		return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
	}
	void main() {
		if (vKind > ${(FACE_CROWN - 0.5).toFixed(1)}) {
			gl_FragColor = vec4(vTint * (0.25 + vFinished * (0.75 + 0.5 * vHighlight)), 1.0);
			return;
		}
		if (vKind > ${(FACE_ROOF - 0.5).toFixed(1)}) {
			gl_FragColor = vec4(uRoof, 1.0);
			return;
		}
		vec2 cell = vCell + vWindows.xy;
		vec2 atlasUv = cell / vec2(${ATLAS_COLUMNS.toFixed(1)}, ${ATLAS_ROWS.toFixed(1)});
		vec3 pane = mix(texture2D(uHomeAtlas, atlasUv).rgb, texture2D(uOfficeAtlas, atlasUv).rgb, vWindows.z);
		float glass = step(0.004, max(pane.r, max(pane.g, pane.b)));
		// Each pane has its own place in the switch-on order. As the lit share sweeps past it, it strikes, stutters
		// for a moment, then holds (the site's switch-on grammar).
		float order = hash(floor(cell) + vWindows.w * 113.0);
		// Even a city that's all on keeps some rooms dark: at most this share of panes is ever lit.
		float past = (uLit * ${WINDOWS_LIT_AT_MOST.toFixed(2)} - order) / 0.03;
		float stutter = mix(1.0, step(0.45, fract(uTime * 5.0 + order * 41.0)), uSweeping);
		float on = past >= 1.0 ? 1.0 : (past > 0.0 ? stutter : 0.0);
		on = max(on, vAlwaysLit) * vFinished;
		vec3 color = uFacade * vShade + uGlass * glass * (1.0 - on) + pane * mix(vec3(1.0), vTint, 0.5) * on * (1.45 + 0.6 * vHighlight);
		gl_FragColor = vec4(color, 1.0);
	}
`;

function atlasTexture(kind: 'office' | 'home'): CanvasTexture {
	const texture = new CanvasTexture(drawWindowAtlas(kind));
	texture.wrapS = RepeatWrapping;
	texture.wrapT = RepeatWrapping;
	// No mipmaps: far away, each pixel catches one pane or the dark wall between, so the distant city glitters
	// like real lights instead of greying into flat boxes. The camera holds still, so nothing shimmers.
	texture.minFilter = LinearFilter;
	texture.generateMipmaps = false;
	return texture;
}

export function createWallMaterial(uniforms: CityUniforms): ShaderMaterial {
	return new ShaderMaterial({
		uniforms: {
			...uniforms,
			uHomeAtlas: { value: atlasTexture('home') },
			uOfficeAtlas: { value: atlasTexture('office') },
			uFacade: { value: new Color(cityPalette.facade) },
			uRoof: { value: new Color(cityPalette.roof) },
			// A pane that's off: `light-dark`, slate at 20% on black.
			uGlass: { value: new Color(cityPalette.slateBright).multiplyScalar(0.2) }
		},
		vertexShader: WALL_VERTEX,
		fragmentShader: WALL_FRAGMENT
	});
}

const GLOW_VERTEX = /* glsl */ `
	attribute vec4 aGlow;
	attribute vec4 aBuild;
	${BUILD_GLSL}
	uniform float uHouseGlow;
	uniform float uNeighbours;
	uniform float uViewportHeight;
	uniform float uPixelRatio;
	varying vec3 vColor;
	varying float vStrength;
	varying float vIsStar;
	varying float vPhase;
	void main() {
		float rise = riseAt(aBuild.y);
		float highlight = isHighlighted(aBuild.z);
		vec3 lifted = position;
		lifted.z = aBuild.x + (lifted.z - aBuild.x) * rise * (1.0 + 0.06 * highlight);
		// kind 0: a friend's crown; 1: the House; 2: the House's neighbours, lit while it blazes.
		float kind = aBuild.w;
		float scale = kind > 1.5 ? 1.0 : (kind > 0.5 ? uHouseGlow : 1.0 + 0.7 * highlight);
		float size = aGlow.w * scale;
		vec4 centre = projectionMatrix * modelViewMatrix * vec4(lifted, 1.0);
		vec4 edge = projectionMatrix * modelViewMatrix * vec4(lifted + vec3(0.0, 0.0, size), 1.0);
		float pixels = length(centre.xy / centre.w - edge.xy / edge.w) * 0.5 * uViewportHeight;
		vColor = aGlow.rgb;
		vStrength = step(0.999, rise) * (kind > 1.5 ? uNeighbours : 1.0) * (kind > 0.5 && kind < 1.5 ? min(1.0, uHouseGlow) : 1.0);
		// Friends and the House are stars: big enough to find from across the city, however far off they are.
		vIsStar = kind > 1.5 ? 0.0 : 1.0;
		vPhase = aBuild.z * 2.4;
		float smallest = kind > 0.5 ? 132.0 : (aGlow.w < 60.0 ? 40.0 : 100.0 * (1.0 + 0.5 * highlight));
		float starPixels = clamp(pixels * 2.4, smallest * uPixelRatio, 230.0 * uPixelRatio);
		float pointSize = vIsStar > 0.5 ? starPixels : clamp(pixels, 4.0, 120.0);
		gl_PointSize = vStrength > 0.0 ? pointSize : 0.0;
		// Its depth is taken from a little above it (nearer the camera), so the ground doesn't slice the glow in half.
		vec4 above = projectionMatrix * modelViewMatrix * vec4(lifted + vec3(0.0, 0.0, size * 1.5), 1.0);
		gl_Position = vec4(centre.xy, above.z / above.w * centre.w, centre.w);
	}
`;

const GLOW_FRAGMENT = /* glsl */ `
	uniform float uTime;
	varying vec3 vColor;
	varying float vStrength;
	varying float vIsStar;
	varying float vPhase;
	// A thin ray along x: bright at the middle, tapering to nothing at its tip.
	float ray(vec2 p, float reach) {
		float along = clamp(1.0 - abs(p.x) / reach, 0.0, 1.0);
		return along * along * exp(-abs(p.y) * 46.0 / max(along, 0.15));
	}
	void main() {
		vec2 offset = gl_PointCoord * 2.0 - 1.0;
		float distanceSquared = dot(offset, offset);
		if (distanceSquared > 1.0) {
			discard;
		}
		if (vIsStar < 0.5) {
			// A hard-edged light with a tight halo: neon, not haze.
			float light = smoothstep(0.06, 0.02, distanceSquared) + exp(-distanceSquared * 7.0) * 0.5;
			gl_FragColor = vec4(vColor * light * vStrength, 1.0);
			return;
		}
		// A star in a constellation: a white-hot core, a wide bloom in their colour, and four long rays with four short
		// ones between. It breathes slowly, each star in its own time.
		float breath = 0.5 + 0.5 * sin(uTime * 1.7 + vPhase);
		float edge = 1.0 - distanceSquared;
		float core = exp(-distanceSquared * 260.0);
		float inner = exp(-distanceSquared * 42.0);
		float bloom = exp(-distanceSquared * 7.0) * edge;
		float reach = 0.78 + 0.22 * breath;
		vec2 turned = vec2(offset.x + offset.y, offset.y - offset.x) * 0.7071;
		float rays = ray(offset, reach) + ray(offset.yx, reach) + 0.5 * (ray(turned, 0.42) + ray(turned.yx, 0.42));
		vec3 hot = mix(vColor, vec3(1.0), 0.8);
		vec3 color = hot * (core * 1.5 + rays * 0.6 * edge) + vColor * (inner * 0.9 + rays * 0.5 * edge + bloom * (0.34 + 0.18 * breath));
		gl_FragColor = vec4(color * vStrength, 1.0);
	}
`;
export function createGlowMaterial(uniforms: CityUniforms): ShaderMaterial {
	return new ShaderMaterial({
		uniforms: { ...uniforms },
		vertexShader: GLOW_VERTEX,
		fragmentShader: GLOW_FRAGMENT,
		transparent: true,
		depthWrite: false,
		blending: AdditiveBlending
	});
}
