import type { CityTransition } from './cityState.ts';
import { cityTween, type CityTween } from './cityTween.ts';
import type { PhotoCrop } from './photoFrame.ts';

/**
 * The photo's own little renderer: one quad in WebGL 1, no library. It shows the poster photo with its lights
 * switched on to the city's lit share (each light strikes on in its turn, as the 3D city's windows do), and leans
 * it a little with the pointer: the ridge in front moves more than the far shore. It only draws while something
 * moves. Without WebGL the plain <img> under it stays, and the pins still work.
 */

/** How far the parallax shifts the nearest layer, as a share of the photo's width. */
export const PARALLAX_STRENGTH = 0.012;

const VERTEX = `
	attribute vec2 position;
	varying vec2 vUv;
	void main() {
		vUv = vec2(position.x * 0.5 + 0.5, 0.5 - position.y * 0.5);
		gl_Position = vec4(position, 0.0, 1.0);
	}
`;

const FRAGMENT = `
	precision highp float;
	uniform sampler2D photo;
	uniform vec2 lean;
	uniform float lit;
	uniform float time;
	uniform float sweeping;
	uniform vec4 crop;
	uniform vec2 cells;
	varying vec2 vUv;
	float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
	float depthAt(float v) { return pow(clamp((v - 0.42) / 0.5, 0.0, 1.0), 1.4); }
	// Smooth value noise: neighbourhoods switch on as soft patches, never as square blocks.
	float noise(vec2 p) {
		vec2 cell = floor(p);
		vec2 f = fract(p);
		f = f * f * (3.0 - 2.0 * f);
		float a = hash(cell);
		float b = hash(cell + vec2(1.0, 0.0));
		float c = hash(cell + vec2(0.0, 1.0));
		float d = hash(cell + vec2(1.0, 1.0));
		return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
	}
	void main() {
		float depth = depthAt(crop.y + vUv.y * crop.w);
		vec2 uv = clamp(vUv + lean * ${PARALLAX_STRENGTH.toFixed(4)} * (depth - 0.25), 0.0, 1.0);
		vec3 color = texture2D(photo, uv).rgb;
		float luma = dot(color, vec3(0.299, 0.587, 0.114));
		// A light is a point brighter than what's around it; broad haze over the port isn't switched.
		vec2 texel = 4.0 / cells / 6.0;
		float around = 0.25 * (
			dot(texture2D(photo, uv + vec2(texel.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114)) +
			dot(texture2D(photo, uv - vec2(texel.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114)) +
			dot(texture2D(photo, uv + vec2(0.0, texel.y)).rgb, vec3(0.299, 0.587, 0.114)) +
			dot(texture2D(photo, uv - vec2(0.0, texel.y)).rgb, vec3(0.299, 0.587, 0.114)));
		float isLight = smoothstep(0.2, 0.45, luma) * smoothstep(0.03, 0.14, luma - around);
		float blend = 0.65 * noise(uv * cells * 0.5) + 0.35 * noise(uv * cells * 1.7 + 17.0);
		float order = clamp((blend - 0.22) / 0.56, 0.0, 1.0);
		float past = (lit - order) / 0.04;
		float stutter = mix(1.0, step(0.45, fract(time * 5.0 + order * 41.0)), sweeping);
		float on = past >= 1.0 ? 1.0 : (past > 0.0 ? mix(past, stutter, sweeping) : 0.0);
		// A light that's off sinks back to what's around it, with a faint trace left (the Light-Off rule), so the
		// city's shape still reads and no dark hole opens in the haze.
		vec3 off = mix(color * (around / max(luma, 0.001)), color, 0.18);
		gl_FragColor = vec4(mix(color, mix(off, color, on), isLight), 1.0);
	}
`;

export interface PhotoLightsOptions {
	readonly parallax: boolean;
	/** Called after each frame with the current lean, so the pins can follow it. */
	readonly onLean: (x: number, y: number) => void;
}

export class PhotoLights {
	readonly #canvas: HTMLCanvasElement;
	readonly #gl: WebGLRenderingContext;
	readonly #program: WebGLProgram;
	readonly #uniforms: Record<string, WebGLUniformLocation | null>;
	readonly #options: PhotoLightsOptions;
	readonly #startedAt = performance.now();
	#crop: PhotoCrop;
	#image: HTMLImageElement;
	#texture: WebGLTexture | null = null;
	#tween: CityTween | null = null;
	#lit = 0;
	#lean = { x: 0, y: 0 };
	#leanTarget = { x: 0, y: 0 };
	#frame = 0;
	#isVisible = true;

	/** Null when WebGL isn't there; the plain photo stays. */
	static create(canvas: HTMLCanvasElement, image: HTMLImageElement, crop: PhotoCrop, options: PhotoLightsOptions): PhotoLights | null {
		const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false, alpha: false });
		if (!gl) {
			return null;
		}
		try {
			return new PhotoLights(canvas, gl, image, crop, options);
		} catch {
			return null;
		}
	}

	private constructor(
		canvas: HTMLCanvasElement,
		gl: WebGLRenderingContext,
		image: HTMLImageElement,
		crop: PhotoCrop,
		options: PhotoLightsOptions
	) {
		this.#canvas = canvas;
		this.#gl = gl;
		this.#image = image;
		this.#crop = crop;
		this.#options = options;
		this.#program = linkProgram(gl);
		gl.useProgram(this.#program);
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
		const position = gl.getAttribLocation(this.#program, 'position');
		gl.enableVertexAttribArray(position);
		gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
		this.#uniforms = Object.fromEntries(
			['photo', 'lean', 'lit', 'time', 'sweeping', 'crop', 'cells'].map((name) => [
				name,
				gl.getUniformLocation(this.#program, name)
			])
		);
		this.#upload();
		this.resize();
	}

	/** The photo changed crop (the window crossed the phone breakpoint): load the new one. */
	setImage(image: HTMLImageElement, crop: PhotoCrop): void {
		this.#image = image;
		this.#crop = crop;
		this.#upload();
		this.#request();
	}

	setLit(lit: number, transition: CityTransition): void {
		const now = this.#seconds();
		const current = this.#tween ? this.#tween.valuesAt(now).lit : this.#lit;
		this.#tween = cityTween(
			{ built: 1, lit: current, houseGlow: 1, neighbours: 0 },
			{ built: 1, lit, houseGlow: 1, neighbours: 0 },
			transition,
			now
		);
		this.#request();
	}

	/** Where the pointer is over the stage, -1 to 1 each way (0, 0 is the middle). */
	lean(x: number, y: number): void {
		if (!this.#options.parallax) {
			return;
		}
		this.#leanTarget = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
		this.#request();
	}

	setVisible(isVisible: boolean): void {
		this.#isVisible = isVisible;
		this.#request();
	}

	resize(): void {
		const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
		const width = Math.max(1, Math.round(this.#canvas.clientWidth * pixelRatio));
		const height = Math.max(1, Math.round(this.#canvas.clientHeight * pixelRatio));
		if (this.#canvas.width !== width || this.#canvas.height !== height) {
			this.#canvas.width = width;
			this.#canvas.height = height;
		}
		this.#request();
	}

	dispose(): void {
		cancelAnimationFrame(this.#frame);
		this.#gl.getExtension('WEBGL_lose_context')?.loseContext();
	}

	#seconds(): number {
		return (performance.now() - this.#startedAt) / 1000;
	}

	#upload(): void {
		const gl = this.#gl;
		if (this.#texture) {
			gl.deleteTexture(this.#texture);
		}
		this.#texture = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, this.#texture);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, this.#image);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	}

	#request(): void {
		if (this.#frame === 0 && this.#isVisible) {
			this.#frame = requestAnimationFrame(this.#draw);
		}
	}

	#draw = (): void => {
		this.#frame = 0;
		const gl = this.#gl;
		const now = this.#seconds();
		const isSweeping = this.#tween?.isMovingAt(now) ?? false;
		if (this.#tween) {
			this.#lit = this.#tween.valuesAt(now).lit;
		}
		this.#lean.x += (this.#leanTarget.x - this.#lean.x) * 0.08;
		this.#lean.y += (this.#leanTarget.y - this.#lean.y) * 0.08;
		const isLeaning =
			Math.abs(this.#leanTarget.x - this.#lean.x) > 0.002 || Math.abs(this.#leanTarget.y - this.#lean.y) > 0.002;
		gl.viewport(0, 0, this.#canvas.width, this.#canvas.height);
		gl.uniform1i(this.#uniforms.photo, 0);
		gl.uniform2f(this.#uniforms.lean, this.#lean.x, this.#lean.y);
		gl.uniform1f(this.#uniforms.lit, this.#lit);
		gl.uniform1f(this.#uniforms.time, now);
		gl.uniform1f(this.#uniforms.sweeping, isSweeping ? 1 : 0);
		gl.uniform4f(this.#uniforms.crop, this.#crop.x, this.#crop.y, this.#crop.width, this.#crop.height);
		// A light "cell" is about six source pixels, a light's size: each one switches on by itself.
		gl.uniform2f(this.#uniforms.cells, this.#image.naturalWidth / 6, this.#image.naturalHeight / 6);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		this.#options.onLean(this.#lean.x, this.#lean.y);
		if (isSweeping || isLeaning) {
			this.#request();
		}
	};
}

function linkProgram(gl: WebGLRenderingContext): WebGLProgram {
	const compile = (type: number, source: string) => {
		const shader = gl.createShader(type);
		if (!shader) {
			throw new Error('No shader');
		}
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
			throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader failed');
		}
		return shader;
	};
	const program = gl.createProgram();
	if (!program) {
		throw new Error('No program');
	}
	gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
	gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		throw new Error(gl.getProgramInfoLog(program) ?? 'Link failed');
	}
	return program;
}
