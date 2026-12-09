/** Which drawn icon a section shows. The UI maps each name to an icon component. */
export type InfoIconName = 'shirt' | 'shopping-bag' | 'house' | 'sparkles';

export interface InfoSection {
	readonly title: string;
	readonly icon: InfoIconName;
	/** Optional one-liner shown above the points, e.g. "Frost & Flannel." */
	readonly headline: string | null;
	readonly points: readonly string[];
}
