import type { PartyEvent } from '#lib/features/events/partyEvent.ts';
import { inRunningOrder } from '#lib/features/events/programSnapshot.ts';
import type { Instant } from '#lib/shared/time/partyTime.ts';

/** One line of the landing page's "The night" teaser. */
export interface LineupMoment {
	readonly at: Instant;
	readonly title: string;
	/** Optional second line, e.g. the names of a run of games. */
	readonly detail: string | null;
}

const GAMES_NAMED_IN_DETAIL = 3;

const isGame = (event: PartyEvent) => event.type === 'Game' || event.type === 'Tournament';

/**
 * Turns the program into a short teaser for the landing page: every event that isn't a game stays, and each run of
 * back-to-back games (tournaments too) becomes one line.
 */
export function lineupMomentsFrom(events: readonly PartyEvent[]): LineupMoment[] {
	const moments: LineupMoment[] = [];
	let gameRun: PartyEvent[] = [];

	for (const event of inRunningOrder(events)) {
		if (isGame(event)) {
			gameRun.push(event);
			continue;
		}
		addGameRun(moments, gameRun);
		gameRun = [];
		moments.push({ at: event.startsAt, title: event.title, detail: null });
	}
	addGameRun(moments, gameRun);
	return moments;
}

function addGameRun(moments: LineupMoment[], gameRun: readonly PartyEvent[]): void {
	if (gameRun.length === 0) {
		return;
	}
	const title = gameRun.length === 1 ? gameRun[0].title : `${gameRun.length} party games`;
	const detail = gameRun.length === 1 ? null : gameNames(gameRun);
	moments.push({ at: gameRun[0].startsAt, title, detail });
}

/** "TikTok Dance-Off, Truth or Dare and Tekken Tournament", or "... and 2 more". */
function gameNames(gameRun: readonly PartyEvent[]): string {
	const named = gameRun.slice(0, GAMES_NAMED_IN_DETAIL).map((event) => event.title);
	const rest = gameRun.length - named.length;
	return rest > 0
		? `${named.join(', ')} and ${rest} more`
		: `${named.slice(0, -1).join(', ')} and ${named.at(-1)}`;
}
