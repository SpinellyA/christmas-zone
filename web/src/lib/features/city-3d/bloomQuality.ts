/**
 * How much glow a device can afford. Lights glow; structure never does. The glow is a tight neon halo, drawn at a
 * fraction of the canvas's resolution: half on desktops, a quarter (and one blur level) on phones, none on a weak
 * or software GPU, where the city stays a crisp line drawing with hard-edged lights.
 */
export type BloomQuality = 'full' | 'lite' | 'off';

/** What the renderer knows about the device when it starts. */
export interface BloomDevice {
	readonly isWebGL2: boolean;
	/** A finger, not a mouse: a phone or a tablet. */
	readonly isCoarsePointer: boolean;
	/** The stage's width in CSS pixels. */
	readonly viewWidth: number;
	/** The GPU's name as WebGL reports it, when it does. */
	readonly gpuName: string | null;
	/** `navigator.deviceMemory` in GB, where the browser tells. */
	readonly deviceMemory?: number;
	/** `navigator.hardwareConcurrency`. */
	readonly cores?: number;
}

/** How one quality draws its glow. */
export interface BloomSettings {
	/** The glow's resolution as a share of the canvas's. */
	readonly resolution: number;
	/** How far each blur level spreads, in its own texels (Gaussian sigma). One entry per level; each level halves. */
	readonly spreads: readonly number[];
	/** How much of each level is added back onto the city. */
	readonly weights: readonly number[];
	/** The glow's overall strength. */
	readonly strength: number;
}

const SOFTWARE_GPU = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/i;
/** Phones and narrow screens get the cheap glow. */
const NARROW = 760;

export function bloomQualityFor(device: BloomDevice): BloomQuality {
	if (!device.isWebGL2 || (device.gpuName !== null && SOFTWARE_GPU.test(device.gpuName))) {
		return 'off';
	}
	if ((device.deviceMemory !== undefined && device.deviceMemory < 2) || (device.cores !== undefined && device.cores <= 2)) {
		return 'off';
	}
	return device.isCoarsePointer || device.viewWidth < NARROW ? 'lite' : 'full';
}

export const BLOOM_SETTINGS: Record<Exclude<BloomQuality, 'off'>, BloomSettings> = {
	full: { resolution: 0.5, spreads: [1.4, 2.2], weights: [1, 0.45], strength: 1.15 },
	lite: { resolution: 0.25, spreads: [1.2], weights: [1], strength: 1.1 }
};
