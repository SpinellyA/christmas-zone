import { error } from '@sveltejs/kit';
import {
	canReadPrivateData,
	leaderboardService,
	participantService,
	partyService,
	venueService
} from '#lib/app/services.ts';
import type { LeaderboardEntry } from '#lib/features/leaderboard/leaderboardEntry.ts';
import type { EntryGenerator, PageLoad } from './$types';

const noScores: LeaderboardEntry[] = [];

/**
 * Prerender one player card per person on the guest list at build time, so each has its own link preview.
 * Anyone invited after the build is still found: the API serves the app shell (with their link preview) and this load
 * runs in the browser. The same-origin image build has nobody to prerender, so every card goes that way.
 */
export const entries: EntryGenerator = async () =>
	(await participantService.getAll()).map((person) => ({ slug: person.slug }));

export const load: PageLoad = async ({ params }) => {
	const person = await participantService.getBySlug(params.slug);
	if (!person) {
		error(404, 'Nobody by that name is coming.');
	}
	// The score only shows to signed-in friends, and the API only gives the leaderboard to them.
	const [board, party, venue] = await Promise.all([
		person.status === 'Joined' && canReadPrivateData()
			? leaderboardService.getLeaderboard()
			: noScores,
		partyService.getDetails(),
		venueService.getBasics()
	]);
	return {
		person,
		party,
		venueName: venue.name,
		score: board.find((entry) => entry.participant.slug === person.slug) ?? null
	};
};
