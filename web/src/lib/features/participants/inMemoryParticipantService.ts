import { EventSource } from '#lib/shared/events/eventSource.ts';
import type { Participant } from './participant.ts';
import type { ParticipantService } from './participantService.ts';
import { demoInviteTokens, participantSeed } from './participantSeed.ts';

/** One demo guest as the mock "database" keeps them: the public profile plus their secret link token. */
interface DemoGuest {
	person: Participant;
	inviteToken: string;
}

function sameText(a: string, b: string): boolean {
	return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/**
 * The mock data's guest list. It also plays the API's database for the demo invite tools and sign-in
 * (`InMemoryAdminInviteService`, `InMemoryJoinService`), which change it through the methods below.
 * Everything resets when the page reloads.
 */
export class InMemoryParticipantService implements ParticipantService {
	readonly #guests: DemoGuest[];
	readonly #changed = new EventSource();

	constructor(seed: readonly Participant[] = participantSeed) {
		this.#guests = seed.map((person) => ({
			person,
			inviteToken: demoInviteTokens[person.slug] ?? `demo-${person.slug}`
		}));
	}

	async getAll(): Promise<readonly Participant[]> {
		return this.#guests.map((guest) => guest.person);
	}

	async getBySlug(slug: string): Promise<Participant | null> {
		return this.#find((guest) => sameText(guest.person.slug, slug))?.person ?? null;
	}

	onChanged(listener: () => void): () => void {
		return this.#changed.listen(listener);
	}

	/** Whose personal link this is, or null. */
	findByToken(token: string): Participant | null {
		return this.#find((guest) => guest.inviteToken === token)?.person ?? null;
	}

	/** Who has this tag (any casing), or null. */
	findByTag(tag: string): Participant | null {
		return this.#find((guest) => sameText(guest.person.tag, tag))?.person ?? null;
	}

	/** True if someone other than `exceptSlug` already has this tag. */
	isTagTaken(tag: string, exceptSlug: string | null = null): boolean {
		const owner = this.findByTag(tag);
		return owner !== null && owner.slug !== exceptSlug;
	}

	inviteTokenOf(slug: string): string | null {
		return this.#find((guest) => guest.person.slug === slug)?.inviteToken ?? null;
	}

	add(person: Participant, inviteToken: string): void {
		this.#guests.push({ person, inviteToken });
		this.#changed.raise();
	}

	/** Replaces a person's profile (same slug). */
	update(person: Participant): void {
		const guest = this.#find((candidate) => candidate.person.slug === person.slug);
		if (guest) {
			guest.person = person;
			this.#changed.raise();
		}
	}

	setInviteToken(slug: string, inviteToken: string): void {
		const guest = this.#find((candidate) => candidate.person.slug === slug);
		if (guest) {
			guest.inviteToken = inviteToken;
		}
	}

	remove(slug: string): void {
		const index = this.#guests.findIndex((guest) => guest.person.slug === slug);
		if (index >= 0) {
			this.#guests.splice(index, 1);
			this.#changed.raise();
		}
	}

	#find(matches: (guest: DemoGuest) => boolean): DemoGuest | undefined {
		return this.#guests.find(matches);
	}
}
