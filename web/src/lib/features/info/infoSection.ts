export interface InfoSection {
	readonly title: string;
	/** Optional one-liner shown above the points, e.g. "Wear something red." */
	readonly headline: string | null;
	readonly points: readonly string[];
}
