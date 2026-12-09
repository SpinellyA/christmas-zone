import { describe, expect, it } from 'vitest';
import { InMemoryPartyService } from '#lib/features/party/inMemoryPartyService.ts';
import { partySeed } from '#lib/features/party/partySeed.ts';
import { InMemoryParticipantService } from '#lib/features/participants/inMemoryParticipantService.ts';
import { ApiProblem, problemMessageOf } from '#lib/shared/http/apiProblem.ts';
import { DAY, HOUR, MINUTE } from '#lib/shared/time/duration.ts';
import { at } from '#lib/shared/time/partyTime.ts';
import { draftOfEvent, emptyEventDraft, requestFromDraft, withType } from './eventDraft.ts';
import { eventFormErrorsFrom } from './eventFormErrors.ts';
import { hasSameMinuteEvents, reorderChoicesAt, slugsAfterMove } from './eventOrder.ts';
import { HOST_NOT_JOINED, STARTS_OUTSIDE_PARTY } from './eventRules.ts';
import { shiftedProgram } from './eventShift.ts';
import {
	clockTimeOf,
	durationLabel,
	offsetMinutesOf,
	partyLengthMinutes,
	startAtOffset,
	startOnPartyNight
} from './eventTime.ts';
import { defaultsFor, formFieldsFor } from './eventTypeDefaults.ts';
import { InMemoryEventService } from './inMemoryEventService.ts';
import type { PartyEvent } from './partyEvent.ts';
import { countDone, eventStateOf, programSnapshot } from './programSnapshot.ts';

const partyStart = partySeed.startsAt; // Sat, Dec 26, 7:00 PM
const partyEnd = partySeed.endsAt; // Sun, Dec 27, 3:00 AM

function mockProgram(now = at(2026, 12, 26, 21, 55)) {
	const party = new InMemoryPartyService();
	const participants = new InMemoryParticipantService();
	const events = new InMemoryEventService({ party, participants, now: () => now, random: () => 0 });
	party.link({
		firstEventStartingFrom: (minutes) => events.firstEventStartingFrom(minutes),
		giftExchangeOffsetMinutes: () => events.giftExchangeOffsetMinutes(),
		secretSantaDrawAt: () => partySeed.secretSantaDrawOn
	});
	return { party, events };
}

describe('event times across midnight', () => {
	it('a clock time at or after the party start is that evening', () => {
		expect(startOnPartyNight('21:45', partyStart)).toBe(at(2026, 12, 26, 21, 45));
		expect(startOnPartyNight('19:00', partyStart)).toBe(partyStart);
	});

	it('a clock time earlier than the party start is past midnight, the next day', () => {
		expect(startOnPartyNight('00:30', partyStart)).toBe(at(2026, 12, 27, 0, 30));
		expect(startOnPartyNight('2:15', partyStart)).toBe(at(2026, 12, 27, 2, 15));
	});

	it('rejects what is not a clock time', () => {
		expect(startOnPartyNight('25:00', partyStart)).toBeNull();
		expect(startOnPartyNight('soon', partyStart)).toBeNull();
	});

	it('offsets are minutes after the party start, both ways round', () => {
		const midnightToast = at(2026, 12, 27, 0, 0);

		expect(offsetMinutesOf(partyStart, midnightToast)).toBe(300);
		expect(startAtOffset(partyStart, 300)).toBe(midnightToast);
		expect(offsetMinutesOf(partyStart, partyStart - 30 * MINUTE)).toBe(-30);
		expect(partyLengthMinutes(partyStart, partyEnd)).toBe(480);
	});

	it('reads clock times back in Manila time, and durations in words', () => {
		expect(clockTimeOf(at(2026, 12, 27, 0, 5))).toBe('00:05');
		expect(durationLabel(45)).toBe('45min');
		expect(durationLabel(90)).toBe('1h 30min');
		expect(durationLabel(120)).toBe('2h');
	});
});

describe('the form only shows what the type uses', () => {
	it('a toast or a meal has no rules, format, teams or scoring', () => {
		expect(formFieldsFor('Toast', 'Everyone')).toEqual({ rules: false, format: false, teams: false, scoring: false });
		expect(formFieldsFor('Meal', 'Everyone')).toEqual({ rules: false, format: false, teams: false, scoring: false });
	});

	it('a game has rules, a format and scoring; teams only in the Teams format', () => {
		expect(formFieldsFor('Game', 'Solo')).toEqual({ rules: true, format: true, teams: false, scoring: true });
		expect(formFieldsFor('Game', 'Teams').teams).toBe(true);
	});

	it('a tournament has rules but no format or scoring choice (one on one, on a bracket)', () => {
		expect(formFieldsFor('Tournament', 'Solo')).toEqual({ rules: true, format: false, teams: false, scoring: false });
		expect(defaultsFor('Tournament')).toEqual({ format: 'Solo', scoring: 'Tournament', durationMinutes: 60 });
	});

	it('switching the type resets what the new type decides, and drops what it hides', () => {
		const game = {
			...emptyEventDraft(partyStart),
			title: 'Charades',
			rules: ['No talking'],
			format: 'Teams' as const,
			teams: [{ name: 'Sleet', memberSlugs: ['bea'] }]
		};

		const toast = withType(game, 'Toast');

		expect(toast).toMatchObject({ title: 'Charades', format: 'Everyone', scoring: 'None', durationMinutes: 15 });
		expect(toast.rules).toEqual([]);
		expect(toast.teams).toEqual([]);
	});

	it('hidden fields are sent as the type defaults, and the start as a real time after midnight', () => {
		const draft = {
			...emptyEventDraft(partyStart, 'Toast'),
			title: ' Midnight toast ',
			startClock: '00:00',
			rules: ['sneaky'],
			format: 'Pairs' as const
		};

		const request = requestFromDraft(draft, partyStart)!;

		expect(request).toMatchObject({
			title: 'Midnight toast',
			type: 'Toast',
			startsAt: at(2026, 12, 27, 0, 0),
			rules: [],
			format: 'Everyone',
			scoring: 'None',
			teams: [],
			where: null,
			hostSlug: null
		});
	});

	it('a saved event fills the form back in', async () => {
		const { events } = mockProgram();
		const tekken = (await events.getEvent('tekken-tournament'))!;

		const draft = draftOfEvent(tekken);

		expect(draft).toMatchObject({ type: 'Tournament', startClock: '21:45', hostSlug: 'dex', durationMinutes: 60 });
		expect(draft.rules).toHaveLength(3);
	});
});

describe('server errors land next to their field', () => {
	it('field errors by name, list items by their list, the party checks by their words', () => {
		const problem = new ApiProblem(400, [], 'test', {
			title: ['Give the event a title.'],
			'rules[2]': ['Keep each rule under 200 characters.'],
			'teams[0].name': ['Give every team a name.'],
			generalErrors: [STARTS_OUTSIDE_PARTY, HOST_NOT_JOINED, 'Something else.']
		});

		expect(eventFormErrorsFrom(problem)).toEqual({
			title: 'Give the event a title.',
			rules: 'Keep each rule under 200 characters.',
			teams: 'Give every team a name.',
			start: STARTS_OUTSIDE_PARTY,
			host: HOST_NOT_JOINED,
			general: 'Something else.'
		});
	});

	it('anything without words falls back to a plain sentence', () => {
		expect(eventFormErrorsFrom(new ApiProblem(403, [], 'x'))).toEqual({ general: "That's not yours to change." });
		expect(eventFormErrorsFrom(new TypeError('offline')).general).toMatch(/Couldn't reach/);
	});
});

describe('the mock program (the API seed, the API rules)', () => {
	it('has the eight events from the API seed, in running order', async () => {
		const { events } = mockProgram();

		expect((await events.getEvents()).map((event) => event.slug)).toEqual([
			'doors-open',
			'welcome-toast',
			'dinner',
			'tiktok-dance-off',
			'truth-or-dare',
			'tekken-tournament',
			'secret-santa-exchange',
			'midnight-toast'
		]);
	});

	it('moving the party moves every event with it, and the gift exchange time too', async () => {
		const { party, events } = mockProgram();
		let changed = 0;
		events.onChanged(() => changed++);

		await party.setDates(partyStart + DAY, partyEnd + DAY);
		const toast = (await events.getEvent('midnight-toast'))!;

		expect(toast.startsAt).toBe(at(2026, 12, 28, 0, 0));
		expect(party.current.exchangeAt).toBe(at(2026, 12, 27, 22, 45));
		expect(changed).toBe(1);
	});

	it('refuses to shorten the party past an event (409, with its title)', async () => {
		const { party } = mockProgram();

		const error = await party.setDates(partyStart, partyStart + 3 * HOUR).catch((e: unknown) => e);

		expect((error as ApiProblem).status).toBe(409);
		expect(problemMessageOf(error)).toBe(
			'"Secret Santa exchange" would start after the party ends. Move it earlier first.'
		);
	});

	it('refuses dates that end before they start, or run over a day (under endsAt)', async () => {
		const { party } = mockProgram();

		const backwards = (await party.setDates(partyStart, partyStart).catch((e: unknown) => e)) as ApiProblem;
		const tooLong = (await party.setDates(partyStart, partyStart + 25 * HOUR).catch((e: unknown) => e)) as ApiProblem;

		expect(backwards.fieldErrors.endsAt).toEqual(['The party has to end after it starts.']);
		expect(tooLong.fieldErrors.endsAt).toEqual(['Keep the party under 24 hours.']);
	});

	it('creates an event with a slug from its title, stored relative to the start', async () => {
		const { events } = mockProgram();

		const created = await events.create({
			...requestFromDraft({ ...emptyEventDraft(partyStart), title: 'Karaoke!', startClock: '01:00' }, partyStart)!
		});

		expect(created).toMatchObject({ slug: 'karaoke', startOffsetMinutes: 360, scoring: 'Podium', format: 'Solo' });
	});

	it('refuses an event outside the party, and a host who has not joined', async () => {
		const { events } = mockProgram();
		const request = requestFromDraft({ ...emptyEventDraft(partyStart), title: 'Late', startClock: '04:00' }, partyStart)!;

		const outside = (await events.create(request).catch((e: unknown) => e)) as ApiProblem;
		const host = (await events
			.create({ ...request, startsAt: partyStart, hostSlug: 'kai' })
			.catch((e: unknown) => e)) as ApiProblem;

		expect(outside.fieldErrors.generalErrors).toEqual([STARTS_OUTSIDE_PARTY]);
		expect(host.messages).toEqual([HOST_NOT_JOINED]);
	});

	it("won't turn scoring off while a result exists (409)", async () => {
		const { events } = mockProgram();
		const tiktok = (await events.getEvent('tiktok-dance-off'))!;

		const error = await events
			.update('tiktok-dance-off', { ...draftRequestOf(tiktok), scoring: 'None' })
			.catch((e: unknown) => e);

		expect((error as ApiProblem).status).toBe(409);
	});

	it('records a podium for a Podium event, and refuses one for a tournament', async () => {
		const { events } = mockProgram();
		await events.update('truth-or-dare', { ...draftRequestOf((await events.getEvent('truth-or-dare'))!), scoring: 'Podium', format: 'Solo' });

		const saved = await events.recordResults('truth-or-dare', [
			{ place: 1, participantSlugs: ['dana'] },
			{ place: 2, participantSlugs: ['bea'] },
			{ place: 3, participantSlugs: ['dex'] }
		]);
		const tournament = (await events.recordResults('tekken-tournament', []).catch((e: unknown) => e)) as ApiProblem;

		expect(saved.results?.placements).toHaveLength(3);
		expect(tournament.status).toBe(409);
	});

	it('runs the Tekken bracket to a podium that writes itself', async () => {
		const { events } = mockProgram();
		await events.setEntrants('tekken-tournament', ['sam', 'mika', 'dex', 'drew']);
		const seeded = (await events.getEvent('tekken-tournament'))!.bracket!;
		const [first, second] = seeded.rounds[0].matches;

		await events.recordMatchWinner('tekken-tournament', first.id, first.playerASlug);
		await events.recordMatchWinner('tekken-tournament', second.id, second.playerBSlug);
		const final = (await events.getEvent('tekken-tournament'))!.bracket!.rounds[1].matches[0];
		const done = await events.recordMatchWinner('tekken-tournament', final.id, final.playerBSlug);

		expect(done.bracket?.championSlug).toBe(second.playerBSlug);
		expect(done.results?.placements.map((p) => p.participantSlugs)).toEqual([
			[second.playerBSlug],
			[first.playerASlug],
			[first.playerBSlug, second.playerASlug]
		]);

		const undone = await events.recordMatchWinner('tekken-tournament', first.id, null);
		expect(undone.results).toBeNull();
		expect(undone.bracket?.championSlug).toBeNull();
	});

	it('refuses a bye, a waiting match, and entrants who have not joined', async () => {
		const { events } = mockProgram();

		const bye = (await events.recordMatchWinner('tekken-tournament', 'r1m1', 'dex').catch((e: unknown) => e)) as ApiProblem;
		const invited = (await events.setEntrants('tekken-tournament', ['kai', 'sam']).catch((e: unknown) => e)) as ApiProblem;

		expect(bye.status).toBe(409);
		expect(problemMessageOf(invited)).toBe('Everyone in the bracket has to have joined the party.');
	});

	it('reorders only by sending every slug once', async () => {
		const { events } = mockProgram();
		const slugs = (await events.getEvents()).map((event) => event.slug);

		const error = (await events.reorder(slugs.slice(1)).catch((e: unknown) => e)) as ApiProblem;
		await events.reorder([...slugs].reverse());

		expect(problemMessageOf(error)).toBe("Send every event's slug exactly once.");
		// Start times still decide the order; the Host's order only breaks same-minute ties.
		expect((await events.getEvents()).map((event) => event.slug)).toEqual(slugs);
	});
});

/** An event as a full request (an update replaces every field). */
function draftRequestOf(event: PartyEvent) {
	return requestFromDraft(draftOfEvent(event), partyStart)!;
}

describe('same-minute ordering', () => {
	const at730 = { startsAt: at(2026, 12, 26, 19, 30) } as PartyEvent;
	const list = [
		{ ...at730, slug: 'a' },
		{ ...at730, slug: 'b' },
		{ ...at730, slug: 'c', startsAt: at(2026, 12, 26, 20, 0) }
	] as PartyEvent[];

	it('arrows only between events at the same minute', () => {
		expect(reorderChoicesAt(list, 0)).toEqual({ canMoveUp: false, canMoveDown: true });
		expect(reorderChoicesAt(list, 1)).toEqual({ canMoveUp: true, canMoveDown: false });
		expect(reorderChoicesAt(list, 2)).toEqual({ canMoveUp: false, canMoveDown: false });
		expect(hasSameMinuteEvents(list)).toBe(true);
	});

	it('a move swaps with the neighbour and sends every slug', () => {
		expect(slugsAfterMove(list, 'b', 'up')).toEqual(['b', 'a', 'c']);
	});
});

describe('"everything moves with it"', () => {
	it('previews each event at its new time, and flags the ones that would start after the new end', async () => {
		const { events } = mockProgram();
		const program = await events.getEvents();

		const later = shiftedProgram(program, partyStart + HOUR, partyEnd + HOUR);
		const shorter = shiftedProgram(program, partyStart, partyStart + 3 * HOUR);

		expect(later.find((row) => row.slug === 'dinner')!.to).toBe(at(2026, 12, 26, 20, 45));
		expect(later.every((row) => !row.startsAfterEnd)).toBe(true);
		expect(shorter.filter((row) => row.startsAfterEnd).map((row) => row.slug)).toEqual([
			'secret-santa-exchange',
			'midnight-toast'
		]);
	});
});

describe('now and next, by time', () => {
	it('mid-party: the Tekken Tournament is on, the gift exchange is next, the TikTok game is done', async () => {
		const { events } = mockProgram();
		const program = await events.getEvents();

		const snapshot = programSnapshot(program, at(2026, 12, 26, 21, 55), partyEnd);
		const stateOf = (slug: string) => eventStateOf(program.find((event) => event.slug === slug)!, snapshot);

		expect(snapshot.current?.slug).toBe('tekken-tournament');
		expect(snapshot.next?.slug).toBe('secret-santa-exchange');
		expect(stateOf('tiktok-dance-off')).toBe('Done');
		expect(stateOf('midnight-toast')).toBe('Later');
		expect(countDone(program, snapshot)).toBe(5);
	});

	it('between events nothing is "now", and after the party nothing is next', async () => {
		const { events } = mockProgram();
		const program = await events.getEvents();

		expect(programSnapshot(program, at(2026, 12, 26, 23, 50), partyEnd).current).toBeNull();
		expect(programSnapshot(program, at(2026, 12, 27, 3, 30), partyEnd)).toMatchObject({ current: null, next: null });
	});
});
