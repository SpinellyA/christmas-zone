import { SvelteSet } from 'svelte/reactivity';
import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
import type { AdminLocationRow } from './adminLocationRow.ts';
import type { AdminLocationService } from './adminLocationService.ts';
import type { LocationChange } from './locationChange.ts';
import { optimisticRow, savedMessage } from './optimisticRow.ts';

/** A line under the tools: what just happened, or what went wrong. */
export interface DeskMessage {
	readonly tone: 'saved' | 'problem';
	readonly text: string;
}

/**
 * Admin → Locations' state: everyone's row, who is picked, the search, and the saves. A change shows at once
 * (optimistic) and is put back as it was if the server says no. When two changes to one person overlap, only the
 * newest answer counts.
 */
export class LocationDesk {
	rows: AdminLocationRow[] = $state([]);
	selectedSlug: string | null = $state(null);
	query = $state('');
	message: DeskMessage | null = $state(null);
	isLoading = $state(true);
	loadProblem: string | null = $state(null);
	readonly #saving = new SvelteSet<string>();
	readonly #service: AdminLocationService;
	readonly #latest = new Map<string, number>();
	#nextTicket = 0;

	constructor(service: AdminLocationService) {
		this.#service = service;
	}

	get selected(): AdminLocationRow | null {
		return this.rows.find((row) => row.slug === this.selectedSlug) ?? null;
	}

	/** The rows that match the search (tag, full name or area), in guest-list order. */
	get visibleRows(): AdminLocationRow[] {
		const words = this.query.trim().toLowerCase();
		if (!words) {
			return this.rows;
		}
		return this.rows.filter((row) =>
			[row.tag, row.fullName, row.location?.area ?? '', row.livesAtHouse ? 'tcz house' : '']
				.join(' ')
				.toLowerCase()
				.includes(words)
		);
	}

	isSaving(slug: string): boolean {
		return this.#saving.has(slug);
	}

	async load(): Promise<void> {
		try {
			this.rows = [...(await this.#service.list())];
			this.loadProblem = null;
		} catch (error) {
			this.loadProblem = problemMessageOf(error);
		} finally {
			this.isLoading = false;
		}
	}

	/** Reads the list again (someone else changed the guest list), keeping anything still saving as it is. */
	async refresh(): Promise<void> {
		try {
			const fresh = await this.#service.list();
			this.rows = fresh.map((row) => (this.#saving.has(row.slug) ? (this.#rowOf(row.slug) ?? row) : row));
		} catch {
			// The list on screen stays; the next change or reload tries again.
		}
	}

	select(slug: string | null): void {
		this.selectedSlug = slug;
		this.message = null;
	}

	async apply(slug: string, change: LocationChange): Promise<boolean> {
		const before = this.#rowOf(slug);
		if (!before) {
			return false;
		}
		const ticket = ++this.#nextTicket;
		this.#latest.set(slug, ticket);
		this.#put(optimisticRow(before, change));
		this.#saving.add(slug);
		try {
			const saved = await this.#service.set(slug, change);
			if (this.#latest.get(slug) === ticket) {
				this.#put(saved);
				this.message = { tone: 'saved', text: savedMessage(saved, change) };
			}
			return true;
		} catch (error) {
			if (this.#latest.get(slug) === ticket) {
				this.#put(before);
				this.message = { tone: 'problem', text: `${problemMessageOf(error)} ${before.tag} is back where they were.` };
			}
			return false;
		} finally {
			if (this.#latest.get(slug) === ticket) {
				this.#saving.delete(slug);
			}
		}
	}

	#rowOf(slug: string): AdminLocationRow | null {
		return this.rows.find((row) => row.slug === slug) ?? null;
	}

	#put(row: AdminLocationRow): void {
		this.rows = this.rows.map((existing) => (existing.slug === row.slug ? row : existing));
	}
}
