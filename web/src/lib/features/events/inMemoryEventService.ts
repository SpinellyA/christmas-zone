import type { PodiumPlace } from '#lib/features/leaderboard/gameResult.ts';
import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
import type { ParticipantService } from '#lib/features/participants/participantService.ts';
import { hasJoined } from '#lib/features/participants/participant.ts';
import { EventSource } from '#lib/shared/events/eventSource.ts';
import { ApiProblem } from '#lib/shared/http/apiProblem.ts';
import { refusal } from '#lib/shared/http/refusal.ts';
import type { Instant } from '#lib/shared/time/partyTime.ts';
import type { EventRecord } from './eventRecord.ts';
import type { EventRequest } from './eventRequest.ts';
import { eventProblems, HAS_RESULTS, podiumProblem } from './eventRules.ts';
import { createEventSeed } from './eventSeed.ts';
import type { EventService } from './eventService.ts';
import { offsetMinutesOf, partyLengthMinutes, startAtOffset } from './eventTime.ts';
import { inRunningOrder } from './programSnapshot.ts';
import type { PartyEvent } from './partyEvent.ts';
import {
	buildBracket,
	MAXIMUM_ENTRANTS,
	MINIMUM_ENTRANTS,
	NO_SUCH_MATCH,
	podiumOf,
	problemWithWinner,
	seedEntrants,
	WINNER_NOT_IN_MATCH,
	withWinner
} from './singleEliminationBracket.ts';

export const NOT_A_TOURNAMENT = "This event isn't a tournament. Set its scoring to Tournament first.";
export const SET_ENTRANTS_FIRST = "Set the bracket's entrants first.";
export const REORDER_NEEDS_EVERY_SLUG = "Send every event's slug exactly once.";

/** What the mock program needs from elsewhere: the party's times, who has joined, the clock, and dice for seeding. */
export interface InMemoryEventDependencies {
	readonly party: {
		readonly current: Pick<PartyDetails, 'startsAt' | 'endsAt'>;
		onChanged(listener: () => void): () => void;
	};
	readonly participants: ParticipantService;
	readonly now: () => Instant;
	readonly random?: () => number;
}

/**
 * The mock program, keeping the API's rules: events stored as minutes after the party start (so they move with it),
 * the same checks and messages, podiums, and single-elimination brackets that write the podium when the final is
 * decided. Everything resets when the page reloads.
 */
export class InMemoryEventService implements EventService {
	#records: EventRecord[];
	readonly #deps: InMemoryEventDependencies;
	readonly #changed = new EventSource();

	constructor(deps: InMemoryEventDependencies, seed: EventRecord[] = createEventSeed()) {
		this.#deps = deps;
		this.#records = seed;
		// The party moved: every event's real time moved with it.
		deps.party.onChanged(() => this.#changed.raise());
	}

	async getEvents(): Promise<readonly PartyEvent[]> {
		return inRunningOrder(this.#records.map((record) => this.#toEvent(record)));
	}

	async getEvent(slug: string): Promise<PartyEvent | null> {
		const record = this.#find(slug);
		return record ? this.#toEvent(record) : null;
	}

	/** For the party's own checks: the first event starting at or after `minutes`, by title. */
	firstEventStartingFrom(minutes: number): string | null {
		return (
			[...this.#records]
				.sort((a, b) => a.startOffsetMinutes - b.startOffsetMinutes)
				.find((record) => record.startOffsetMinutes >= minutes)?.title ?? null
		);
	}

	/** When the gift exchange starts, in minutes after the party starts. */
	giftExchangeOffsetMinutes(): number | null {
		const exchanges = this.#records
			.filter((record) => record.type === 'GiftExchange')
			.sort((a, b) => a.startOffsetMinutes - b.startOffsetMinutes);
		return exchanges[0]?.startOffsetMinutes ?? null;
	}

	async create(request: EventRequest): Promise<PartyEvent> {
		const offset = await this.#check(request);
		const record: EventRecord = {
			...this.#fieldsOf(request, offset),
			slug: this.#uniqueSlug(request.title),
			sortOrder: Math.max(0, ...this.#records.map((existing) => existing.sortOrder)) + 1,
			results: null,
			bracket: null
		};
		this.#records.push(record);
		this.#changed.raise();
		return this.#toEvent(record);
	}

	async update(slug: string, request: EventRequest): Promise<PartyEvent> {
		const existing = this.#require(slug);
		const offset = await this.#check(request);
		if (request.scoring === 'None' && existing.results) {
			throw refusal(409, HAS_RESULTS);
		}
		const leavesTournament = existing.scoring === 'Tournament' && request.scoring !== 'Tournament';
		return this.#save({
			...existing,
			...this.#fieldsOf(request, offset),
			bracket: leavesTournament ? null : existing.bracket
		});
	}

	async remove(slug: string): Promise<void> {
		this.#require(slug);
		this.#records = this.#records.filter((record) => record.slug !== slug);
		this.#changed.raise();
	}

	async reorder(slugs: readonly string[]): Promise<readonly PartyEvent[]> {
		const known = new Set(this.#records.map((record) => record.slug));
		if (slugs.length !== known.size || new Set(slugs).size !== slugs.length || !slugs.every((slug) => known.has(slug))) {
			throw refusal(400, REORDER_NEEDS_EVERY_SLUG);
		}
		this.#records = this.#records.map((record) => ({ ...record, sortOrder: slugs.indexOf(record.slug) + 1 }));
		this.#changed.raise();
		return this.getEvents();
	}

	async recordResults(slug: string, placements: readonly PodiumPlace[]): Promise<PartyEvent> {
		const record = this.#require(slug);
		const problem = podiumProblem(this.#toEvent(record), placements, await this.#joinedSlugs());
		if (problem) {
			throw refusal(problem.status, problem.message);
		}
		const ordered = [...placements].sort((a, b) => a.place - b.place);
		return this.#save({ ...record, results: { recordedAt: this.#deps.now(), placements: ordered } });
	}

	async clearResults(slug: string): Promise<void> {
		const record = this.#require(slug);
		if (record.scoring === 'Tournament') {
			throw refusal(409, "A tournament's podium comes from its bracket. Record the matches instead.");
		}
		this.#save({ ...record, results: null });
	}

	async setEntrants(slug: string, participantSlugs: readonly string[]): Promise<PartyEvent> {
		const record = this.#require(slug);
		if (record.scoring !== 'Tournament') {
			throw refusal(409, NOT_A_TOURNAMENT);
		}
		const slugs = participantSlugs.map((candidate) => candidate.trim().toLowerCase());
		if (slugs.length < MINIMUM_ENTRANTS || slugs.length > MAXIMUM_ENTRANTS) {
			throw refusal(400, 'A bracket needs between 2 and 64 people.', 'participantSlugs');
		}
		if (new Set(slugs).size !== slugs.length) {
			throw refusal(400, 'Someone is in the bracket twice.', 'participantSlugs');
		}
		const joined = await this.#joinedSlugs();
		if (!slugs.every((candidate) => joined.has(candidate))) {
			throw refusal(400, 'Everyone in the bracket has to have joined the party.', 'participantSlugs');
		}
		const seeded = seedEntrants(slugs, this.#deps.random);
		return this.#save({ ...record, results: null, bracket: { seeded, winners: {} } });
	}

	async recordMatchWinner(slug: string, id: string, winnerSlug: string | null): Promise<PartyEvent> {
		const record = this.#require(slug);
		if (record.scoring !== 'Tournament') {
			throw refusal(409, NOT_A_TOURNAMENT);
		}
		if (!record.bracket) {
			throw refusal(409, SET_ENTRANTS_FIRST);
		}
		const matchId = id.toLowerCase();
		const before = buildBracket(record.bracket.seeded, record.bracket.winners);
		const problem = problemWithWinner(before, matchId, winnerSlug);
		if (problem === NO_SUCH_MATCH) {
			throw new ApiProblem(404, [], `404: ${problem}`);
		}
		if (problem) {
			throw refusal(problem === WINNER_NOT_IN_MATCH ? 400 : 409, problem);
		}
		const winners = withWinner(record.bracket.seeded, record.bracket.winners, matchId, winnerSlug);
		const podium = podiumOf(buildBracket(record.bracket.seeded, winners));
		const results = podium
			? {
					recordedAt: this.#deps.now(),
					placements: [
						{ place: 1, participantSlugs: [podium.championSlug] },
						{ place: 2, participantSlugs: [podium.runnerUpSlug] },
						...(podium.sharedThirdSlugs.length > 0
							? [{ place: 3, participantSlugs: podium.sharedThirdSlugs }]
							: [])
					]
				}
			: null;
		return this.#save({ ...record, bracket: { seeded: record.bracket.seeded, winners }, results });
	}

	onChanged(listener: () => void): () => void {
		return this.#changed.listen(listener);
	}

	#toEvent(record: EventRecord): PartyEvent {
		const { startsAt } = this.#deps.party.current;
		const eventStart = startAtOffset(startsAt, record.startOffsetMinutes);
		return {
			...record,
			startsAt: eventStart,
			endsAt: startAtOffset(eventStart, record.durationMinutes),
			bracket: record.bracket ? buildBracket(record.bracket.seeded, record.bracket.winners) : null
		};
	}

	/** Runs the API's checks; answers the start as minutes after the party start. */
	async #check(request: EventRequest): Promise<number> {
		const { startsAt, endsAt } = this.#deps.party.current;
		const offset = offsetMinutesOf(startsAt, request.startsAt);
		const problems = eventProblems(request, offset, partyLengthMinutes(startsAt, endsAt), await this.#joinedSlugs());
		if (problems.length > 0) {
			const byField: Record<string, string[]> = {};
			for (const problem of problems) {
				(byField[problem.field] ??= []).push(problem.message);
			}
			throw new ApiProblem(400, problems.map((problem) => problem.message), '400: event form', byField);
		}
		return offset;
	}

	#fieldsOf(request: EventRequest, offset: number) {
		return {
			title: request.title.trim(),
			type: request.type,
			startOffsetMinutes: offset,
			durationMinutes: request.durationMinutes,
			where: request.where,
			hostSlug: request.hostSlug,
			agenda: request.agenda,
			rules: [...request.rules],
			format: request.format,
			teams: request.teams.map((team) => ({ name: team.name, memberSlugs: [...team.memberSlugs] })),
			scoring: request.scoring,
			whatToBring: request.whatToBring
		};
	}

	#save(record: EventRecord): PartyEvent {
		this.#records = this.#records.map((existing) => (existing.slug === record.slug ? record : existing));
		this.#changed.raise();
		return this.#toEvent(record);
	}

	#find(slug: string): EventRecord | undefined {
		return this.#records.find((record) => record.slug === slug.toLowerCase());
	}

	#require(slug: string): EventRecord {
		const record = this.#find(slug);
		if (!record) {
			throw new ApiProblem(404, [], `404: no event ${slug}`);
		}
		return record;
	}

	async #joinedSlugs(): Promise<Set<string>> {
		const everyone = await this.#deps.participants.getAll();
		return new Set(everyone.filter(hasJoined).map((person) => person.slug));
	}

	#uniqueSlug(title: string): string {
		const base =
			title
				.toLowerCase()
				.normalize('NFKD')
				.replace(/[^a-z0-9]+/g, '-')
				.replace(/^-+|-+$/g, '')
				.slice(0, 60) || 'event';
		let slug = base;
		for (let suffix = 2; this.#find(slug); suffix++) {
			slug = `${base}-${suffix}`;
		}
		return slug;
	}
}
