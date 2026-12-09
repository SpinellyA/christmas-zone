/** The panels that take turns on the left of the TV screen, in rotation order. */
export const partyPanels = [
	'NowAndNext',
	'Leaderboard',
	'NextEventCountdown',
	'LatestAnnouncement',
	'WhoIsHere'
] as const;

export type PartyPanel = (typeof partyPanels)[number];

/** The short name of each panel, shown in the row of lights that says which panel is up. */
export const partyPanelLabels: Readonly<Record<PartyPanel, string>> = {
	NowAndNext: 'Now and next',
	Leaderboard: 'Leaderboard',
	NextEventCountdown: 'Countdown',
	LatestAnnouncement: 'News',
	WhoIsHere: 'The crew'
};

/** Cycles through the TV panels in order, wrapping back to the first. */
export class PartyPanelRotation {
	#index = 0;

	get current(): PartyPanel {
		return partyPanels[this.#index];
	}

	get position(): number {
		return this.#index;
	}

	get count(): number {
		return partyPanels.length;
	}

	advance(): void {
		this.#index = (this.#index + 1) % partyPanels.length;
	}
}
