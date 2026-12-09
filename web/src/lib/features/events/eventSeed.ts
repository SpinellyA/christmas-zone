import { partyNightAt } from '#lib/features/party/partyNight.ts';
import type { EventRecord } from './eventRecord.ts';

type SeedEvent = Omit<EventRecord, 'sortOrder' | 'results' | 'bracket' | 'teams' | 'rules' | 'hostSlug' | 'whatToBring'> &
	Partial<Pick<EventRecord, 'results' | 'bracket' | 'teams' | 'rules' | 'hostSlug' | 'whatToBring'>>;

function seed(event: SeedEvent, sortOrder: number): EventRecord {
	return {
		hostSlug: null,
		rules: [],
		teams: [],
		whatToBring: null,
		results: null,
		bracket: null,
		...event,
		sortOrder
	};
}

/**
 * The mock program: the API's first eight events (`EventSeed.cs`), with the same slugs, times and words, plus a few
 * demo touches the empty API can't have yet: hosts, the TikTok podium already recorded, and the Tekken bracket
 * half-played (two byes, two first-round matches decided), so the "Mid-party" clock has something to show.
 */
export function createEventSeed(): EventRecord[] {
	return [
		seed(
			{
				slug: 'doors-open',
				title: 'Doors open',
				type: 'FreeTime',
				startOffsetMinutes: 0,
				durationMinutes: 30,
				where: 'Front door',
				agenda: 'Grab a drink, find your name tag and say hi.',
				format: 'Everyone',
				scoring: 'None'
			},
			1
		),
		seed(
			{
				slug: 'welcome-toast',
				title: 'Welcome toast',
				type: 'Toast',
				startOffsetMinutes: 30,
				durationMinutes: 15,
				where: 'Living room',
				hostSlug: 'andi',
				agenda: 'The Host raises a glass and goes over the house rules.',
				format: 'Everyone',
				scoring: 'None'
			},
			2
		),
		seed(
			{
				slug: 'dinner',
				title: 'Potluck dinner',
				type: 'Meal',
				startOffsetMinutes: 45,
				durationMinutes: 60,
				where: 'Dining table',
				agenda: "Everyone's dishes on the long table. Eat first, games after.",
				format: 'Everyone',
				scoring: 'None',
				whatToBring: 'Your potluck dish (see the Potluck page)'
			},
			3
		),
		seed(
			{
				slug: 'tiktok-dance-off',
				title: 'TikTok Dance-Off',
				type: 'Game',
				startOffsetMinutes: 105,
				durationMinutes: 30,
				where: 'Living room',
				hostSlug: 'faye',
				agenda: 'Pairs learn a trending TikTok dance and perform it for the room.',
				rules: [
					'Each pair draws a trending dance from the hat.',
					'Five minutes to learn it, then perform it once.',
					"The room votes; you can't vote for your own pair."
				],
				format: 'Pairs',
				scoring: 'Podium',
				whatToBring: 'A phone with TikTok, and comfy shoes',
				results: {
					recordedAt: partyNightAt(21, 17),
					placements: [
						{ place: 1, participantSlugs: ['sam', 'toni'] },
						{ place: 2, participantSlugs: ['bea', 'pia'] },
						{ place: 3, participantSlugs: ['mika', 'sky'] }
					]
				}
			},
			4
		),
		seed(
			{
				slug: 'truth-or-dare',
				title: 'Truth or Dare',
				type: 'Game',
				startOffsetMinutes: 135,
				durationMinutes: 30,
				where: 'Living room',
				agenda: 'The classic, in a circle. Keep it fun, keep it kind.',
				rules: [
					"Spin the bottle to pick who's up.",
					'Truth or dare: your call, but only two truths in a row.',
					'Anyone can pass once, no questions asked.'
				],
				format: 'Everyone',
				scoring: 'None'
			},
			5
		),
		seed(
			{
				slug: 'tekken-tournament',
				title: 'Tekken Tournament',
				type: 'Tournament',
				startOffsetMinutes: 165,
				durationMinutes: 60,
				where: 'Living room TV',
				hostSlug: 'dex',
				agenda: 'Single elimination, one-on-one. The champion takes the crown (and 5 points).',
				rules: [
					'Best of three rounds per match; the final is best of five.',
					'Pick any character; switching between matches is fine.',
					'The loser hands the controller to the next match.'
				],
				format: 'Solo',
				scoring: 'Tournament',
				whatToBring: 'Your own controller, if you have one',
				bracket: {
					seeded: ['dex', 'sam', 'mika', 'drew', 'tala', 'andi'],
					winners: { r1m2: 'drew', r1m4: 'mika' }
				}
			},
			6
		),
		seed(
			{
				slug: 'secret-santa-exchange',
				title: 'Secret Santa exchange',
				type: 'GiftExchange',
				startOffsetMinutes: 225,
				durationMinutes: 45,
				where: 'By the tree',
				agenda:
					'Sit in a circle; givers reveal themselves one by one. The whole gift ring shows on the site as it starts.',
				format: 'Everyone',
				scoring: 'None',
				whatToBring: 'Your wrapped gift, name tag only'
			},
			7
		),
		seed(
			{
				slug: 'midnight-toast',
				title: 'Midnight toast and group photo',
				type: 'Toast',
				startOffsetMinutes: 300,
				durationMinutes: 15,
				where: 'Living room',
				agenda: 'One last toast, then everyone lines up for the photo.',
				format: 'Everyone',
				scoring: 'None'
			},
			8
		)
	];
}
