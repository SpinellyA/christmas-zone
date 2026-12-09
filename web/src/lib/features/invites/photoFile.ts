/** The biggest photo the API accepts: 8 MB. */
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

/** What the file picker offers. HEIC is left out on purpose: the server can't read it yet. */
export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp';

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

/** The bits of a `File` this check reads, so tests don't need a real one. */
export interface PhotoFileFacts {
	readonly name: string;
	readonly type: string;
	readonly size: number;
}

function isHeic(file: PhotoFileFacts): boolean {
	return /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
}

/**
 * Checks a picked photo before it's sent, in the same words as the API: JPEG, PNG or WebP, up to 8 MB.
 * The server checks again (and is the one that really reads the picture).
 */
export function photoFileProblem(file: PhotoFileFacts): string | null {
	if (isHeic(file)) {
		return "HEIC photos aren't supported yet. Save it as a JPEG (or take a screenshot) and try again.";
	}
	if (!ACCEPTED_TYPES.has(file.type.toLowerCase())) {
		return "That file isn't a photo we can read. Use a JPEG, PNG or WebP.";
	}
	if (file.size === 0) {
		return 'That photo is empty.';
	}
	if (file.size > MAX_PHOTO_BYTES) {
		return 'That photo is over 8 MB. Pick a smaller one.';
	}
	return null;
}
