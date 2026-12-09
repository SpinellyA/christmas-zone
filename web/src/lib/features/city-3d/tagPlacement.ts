/** Where a label goes over the city: a hairline leader up from its anchor, the tag at its top. */
export interface TagPlacement {
	/** The anchor (the top of the tower or the roof of the house), in CSS pixels in the view. */
	readonly x: number;
	readonly y: number;
	/** How long the leader is, in px: shortened when the anchor is near the top so the tag stays in view. */
	readonly leader: number;
	/** Which way the tag reads from the leader: to the right, or to the left near the right edge. */
	readonly side: 'right' | 'left';
}

export interface TagOptions {
	readonly viewWidth: number;
	/** The leader's length when there's room. */
	readonly leader: number;
	/** The tag's height plus the margin it needs above the leader. */
	readonly tagHeight: number;
	/** Roughly how wide the tag is, to flip it before it runs off the right edge. */
	readonly tagWidth: number;
	/** The shortest leader worth drawing. */
	readonly minLeader?: number;
}

export function placeTag(anchor: { readonly x: number; readonly y: number }, options: TagOptions): TagPlacement {
	const minLeader = options.minLeader ?? 12;
	const room = anchor.y - options.tagHeight;
	return {
		x: anchor.x,
		y: anchor.y,
		leader: Math.round(Math.max(minLeader, Math.min(options.leader, room))),
		side: anchor.x + options.tagWidth > options.viewWidth - 8 ? 'left' : 'right'
	};
}
