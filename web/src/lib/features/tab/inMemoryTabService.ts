import type { InMemoryPotluckService } from '#lib/features/potluck/inMemoryPotluckService.ts';
import { categoryOrderOf } from '#lib/features/potluck/potluckCategories.ts';
import { hasJoined } from '#lib/features/participants/participant.ts';
import type { ParticipantService } from '#lib/features/participants/participantService.ts';
import { EventSource } from '#lib/shared/events/eventSource.ts';
import { ApiProblem } from '#lib/shared/http/apiProblem.ts';
import { refusal } from '#lib/shared/http/refusal.ts';
import { InMemoryTabLock } from './inMemoryTabLock.ts';
import { TAB_LOCKED_MESSAGE, type Tab, type TabStatus } from './tab.ts';
import { calculateTab, tankProblem } from './tabCalculator.ts';
import type { MyTabUpdate, TabService } from './tabService.ts';

/** A friend's saved settings, like the API's `TabEntry`. */
interface TabEntry {
	tankAmount: number | null;
	agreedNet: number | null;
	isPaid: boolean;
}

/** The demo's starting point: Sam tanks, Bea has agreed, Dex has agreed and paid. */
export interface TabEntrySeed {
	readonly tankAmount?: number;
	/** Agreed to whatever their number is when the tab is first read. */
	readonly agreed?: boolean;
	readonly isPaid?: boolean;
}

export const defaultTabEntrySeed: Readonly<Record<string, TabEntrySeed>> = {
	sam: { tankAmount: 1000 },
	bea: { agreed: true },
	dex: { agreed: true, isPaid: true }
};

/**
 * The mock Tab, worked out from the mock potluck and the joined guests with the API's maths and rules (tanks,
 * agreeing, stale agreements, paid marks, the lock). Everything resets when the page reloads.
 */
export class InMemoryTabService implements TabService {
	readonly #potluck: InMemoryPotluckService;
	readonly #participants: ParticipantService;
	readonly #lock: InMemoryTabLock;
	readonly #entries = new Map<string, TabEntry>();
	#pendingSeed: Readonly<Record<string, TabEntrySeed>> | null;
	readonly #changed = new EventSource();

	constructor(
		potluck: InMemoryPotluckService,
		participants: ParticipantService,
		lock: InMemoryTabLock,
		seed: Readonly<Record<string, TabEntrySeed>> = defaultTabEntrySeed
	) {
		this.#potluck = potluck;
		this.#participants = participants;
		this.#lock = lock;
		this.#pendingSeed = seed;
		for (const [slug, entry] of Object.entries(seed)) {
			this.#entries.set(slug, { tankAmount: entry.tankAmount ?? null, agreedNet: null, isPaid: entry.isPaid ?? false });
		}
		// Any seat change can move the numbers.
		potluck.onSeatsChanged(() => this.#changed.raise());
		participants.onChanged(() => this.#changed.raise());
	}

	async getTab(): Promise<Tab> {
		let tab = await this.#read();
		if (this.#pendingSeed) {
			// The seed's agreements are to the numbers as they first stand.
			for (const [slug, entry] of Object.entries(this.#pendingSeed)) {
				if (entry.agreed) {
					this.#entryOf(slug).agreedNet = tab.members.find((m) => m.participant.slug === slug)?.net ?? null;
				}
			}
			this.#pendingSeed = null;
			tab = await this.#read();
		}
		return tab;
	}

	async updateMine(update: MyTabUpdate, actorSlug: string): Promise<Tab> {
		const entry = this.#entryOf(actorSlug);
		if (update.tankAmount !== entry.tankAmount) {
			const before = await this.getTab();
			if (before.locked) {
				throw refusal(409, TAB_LOCKED_MESSAGE);
			}
			if (update.tankAmount !== null) {
				const problem = tankProblem(update.tankAmount, before.total, before.members.length);
				if (problem) {
					throw refusal(400, problem);
				}
			}
		}
		entry.tankAmount = update.tankAmount;
		const after = await this.#read();
		entry.agreedNet = update.agreed
			? (after.members.find((member) => member.participant.slug === actorSlug)?.net ?? null)
			: null;
		this.#changed.raise();
		return this.#read();
	}

	async setPaid(slug: string, paid: boolean): Promise<Tab> {
		const tab = await this.getTab();
		if (!tab.members.some((member) => member.participant.slug === slug)) {
			throw new ApiProblem(404, [], `404: ${slug} isn't on the tab`);
		}
		this.#entryOf(slug).isPaid = paid;
		this.#changed.raise();
		return this.#read();
	}

	async setLocked(locked: boolean): Promise<Tab> {
		this.#lock.locked = locked;
		this.#changed.raise();
		return this.getTab();
	}

	onChanged(listener: () => void): () => void {
		return this.#changed.listen(listener);
	}

	#entryOf(slug: string): TabEntry {
		let entry = this.#entries.get(slug);
		if (!entry) {
			entry = { tankAmount: null, agreedNet: null, isPaid: false };
			this.#entries.set(slug, entry);
		}
		return entry;
	}

	async #read(): Promise<Tab> {
		const people = (await this.#participants.getAll()).filter(hasJoined);
		const seats = this.#potluck.seats;
		const result = calculateTab(
			people.map((person) => ({ slug: person.slug, tankAmount: this.#entries.get(person.slug)?.tankAmount ?? null })),
			seats
		);
		const bySlug = new Map(people.map((person) => [person.slug, person]));
		return {
			total: result.total,
			fairShare: result.fairShare,
			locked: this.#lock.locked,
			members: result.members.map((line) => {
				const entry = this.#entries.get(line.slug);
				const agreedNet = entry?.agreedNet ?? null;
				const status: TabStatus = entry?.isPaid ? 'Paid' : agreedNet === null ? 'Pending' : 'Agreed';
				return {
					participant: bySlug.get(line.slug)!,
					share: line.share,
					fronted: line.fronted,
					net: line.net,
					tankAmount: line.tankAmount,
					tankActive: line.tankActive,
					status,
					agreedNet,
					agreementStale: agreedNet !== null && agreedNet !== line.net
				};
			}),
			potLines: seats
				.filter((seat) => seat.claimedBySlug !== null && !seat.waived)
				.map((seat, index) => ({ seat, index }))
				.sort((a, b) => categoryOrderOf(a.seat.category) - categoryOrderOf(b.seat.category) || a.index - b.index)
				.map(({ seat }) => ({
					seatId: seat.id,
					label: seat.label,
					category: seat.category,
					price: seat.price,
					claimedBy: seat.claimedBySlug!
				}))
		};
	}
}
