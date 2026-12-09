import type { InMemoryParticipantService } from '#lib/features/participants/inMemoryParticipantService.ts';
import type { Participant } from '#lib/features/participants/participant.ts';
import { ApiProblem } from '#lib/shared/http/apiProblem.ts';
import type { AdminLocationRow } from './adminLocationRow.ts';
import type { AdminLocationService } from './adminLocationService.ts';
import { DEMO_EXACT_PINS } from './demoLocationSeed.ts';
import type { LocationChange } from './locationChange.ts';
import { blurredLocationOf } from './locationBlur.ts';
import { isInsideMetroCebu } from './metroCebuBounds.ts';

const OUTSIDE_CEBU = "That pin is outside Metro Cebu. Drop it somewhere between Talisay, Consolacion and Mactan.";
const NOT_ON_LIST = "They're not on the guest list any more. Refresh and try again.";

/**
 * The mock data's location tools: the same rules as the API, kept in this browser's memory until a reload. It keeps
 * the exact pins itself (they never reach the public guest list) and hands the guest list only the blurred point
 * and its neighbourhood, like the server does.
 */
export class InMemoryAdminLocationService implements AdminLocationService {
	readonly #participants: InMemoryParticipantService;
	readonly #exactPins = new Map<string, { lat: number; lng: number }>();

	constructor(
		participants: InMemoryParticipantService,
		seedPins: Readonly<Record<string, { lat: number; lng: number }>> = DEMO_EXACT_PINS
	) {
		this.#participants = participants;
		for (const [slug, pin] of Object.entries(seedPins)) {
			this.#exactPins.set(slug, { ...pin });
		}
	}

	async list(): Promise<readonly AdminLocationRow[]> {
		const people = await this.#participants.getAll();
		return people.map((person) => this.#rowOf(person));
	}

	async set(slug: string, change: LocationChange): Promise<AdminLocationRow> {
		const person = await this.#participants.getBySlug(slug);
		if (!person) {
			throw new ApiProblem(404, [NOT_ON_LIST], 'Demo refused (404)');
		}
		const updated = this.#apply(person, change);
		this.#participants.update(updated);
		return this.#rowOf(updated);
	}

	#apply(person: Participant, change: LocationChange): Participant {
		switch (change.kind) {
			case 'pin': {
				if (!isInsideMetroCebu(change.lat, change.lng)) {
					throw new ApiProblem(400, [OUTSIDE_CEBU], 'Demo refused (400)', { lat: [OUTSIDE_CEBU] });
				}
				this.#exactPins.set(person.slug, { lat: change.lat, lng: change.lng });
				return {
					...person,
					livesAtHouse: false,
					location: blurredLocationOf(person.slug, change.lat, change.lng)
				};
			}
			case 'house':
				this.#exactPins.delete(person.slug);
				return { ...person, livesAtHouse: true, location: null };
			case 'clear':
				this.#exactPins.delete(person.slug);
				return { ...person, livesAtHouse: false, location: null };
		}
	}

	#rowOf(person: Participant): AdminLocationRow {
		const pin = person.livesAtHouse ? undefined : this.#exactPins.get(person.slug);
		return {
			slug: person.slug,
			tag: person.tag,
			fullName: person.fullName,
			photoUrl: person.photoUrl,
			color: person.color,
			status: person.status,
			livesAtHouse: person.livesAtHouse,
			exactLat: pin?.lat ?? null,
			exactLng: pin?.lng ?? null,
			location: pin ? person.location : null
		};
	}
}
