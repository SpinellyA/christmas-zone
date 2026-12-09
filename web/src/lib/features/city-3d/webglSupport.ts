import { bloomQualityFor, type BloomQuality } from './bloomQuality.ts';

/** What the browser's GPU can do, from a throwaway WebGL 2 context. */
export interface GpuProbe {
	readonly hasWebGL2: boolean;
	/** The GPU's name as WebGL reports it, when it does. */
	readonly gpuName: string | null;
}

export function probeGpu(): GpuProbe {
	try {
		const canvas = document.createElement('canvas');
		const context = canvas.getContext('webgl2');
		if (!context) {
			return { hasWebGL2: false, gpuName: null };
		}
		const info = context.getExtension('WEBGL_debug_renderer_info');
		const name: unknown = context.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : context.RENDERER);
		// Only a test: hand the context straight back, so it doesn't count against the browser's limit.
		context.getExtension('WEBGL_lose_context')?.loseContext();
		return { hasWebGL2: true, gpuName: typeof name === 'string' ? name : null };
	} catch {
		return { hasWebGL2: false, gpuName: null };
	}
}

/** True when the browser can give us a WebGL 2 context. */
export function supportsWebGL(): boolean {
	return probeGpu().hasWebGL2;
}

/** How capable this device is, by the same check the glow used: full, lite (phones) or off (weak GPUs). */
export function deviceQuality(gpu: GpuProbe, viewWidth: number): BloomQuality {
	const navigatorInfo = navigator as Navigator & { deviceMemory?: number };
	return bloomQualityFor({
		isWebGL2: gpu.hasWebGL2,
		isCoarsePointer: matchMedia('(pointer: coarse)').matches,
		viewWidth,
		gpuName: gpu.gpuName,
		deviceMemory: navigatorInfo.deviceMemory,
		cores: navigator.hardwareConcurrency
	});
}

/** The browser asked to save data. */
export function wantsLessData(): boolean {
	const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
	return connection?.saveData === true;
}
