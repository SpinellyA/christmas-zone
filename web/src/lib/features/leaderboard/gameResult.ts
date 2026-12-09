/** One step of a game's podium. Team games list every team member. */
export interface PodiumPlace {
	/** 1, 2 or 3. */
	readonly place: number;
	readonly participantSlugs: readonly string[];
	/** Set for team and pair games. */
	readonly teamName?: string;
}

export interface GameResult {
	readonly gameSlug: string;
	readonly placements: readonly PodiumPlace[];
}
