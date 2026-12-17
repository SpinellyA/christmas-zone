import { refusal } from '#lib/shared/http/refusal.ts';
import { newId } from '#lib/shared/ids/newId.ts';
import type { InMemorySecretSantaService } from './inMemorySecretSantaService.ts';
import { canSwap } from './santaSwapRules.ts';
import { NO_SWAPS, type SantaSwaps } from './santaSwaps.ts';
import type { SantaSwapService } from './santaSwapService.ts';

interface SwapRequest {
	readonly id: string;
	readonly senderSlug: string;
	readonly recipientSlug: string;
	readonly status: 'Pending' | 'Declined' | 'Accepted';
}

/** The mock match swaps, with the API's rules and words, on the mock draw's pairs. */
export class InMemorySantaSwapService implements SantaSwapService {
	readonly #santa: InMemorySecretSantaService;
	#requests: readonly SwapRequest[] = [];
	#drawNumber: number;

	constructor(santa: InMemorySecretSantaService) {
		this.#santa = santa;
		this.#drawNumber = santa.drawNumber;
	}

	async getMine(viewerSlug: string): Promise<SantaSwaps> {
		this.#forgetOldDraw();
		const pairs = this.#santa.pairs;
		const myMatch = pairs.find((pair) => pair.giverSlug === viewerSlug)?.receiverSlug;
		if (!myMatch || (await this.#santa.getState()) !== 'Drawn') {
			return NO_SWAPS;
		}
		const outgoing = this.#requests.find((r) => r.senderSlug === viewerSlug && r.status !== 'Accepted');
		const swapped = this.#requests.find(
			(r) => r.status === 'Accepted' && (r.senderSlug === viewerSlug || r.recipientSlug === viewerSlug)
		);
		return {
			canAsk: pairs
				.map((pair) => pair.giverSlug)
				.filter((slug) => slug !== viewerSlug && slug !== myMatch)
				.sort(),
			outgoing: outgoing
				? { id: outgoing.id, recipientSlug: outgoing.recipientSlug, wasDeclined: outgoing.status === 'Declined' }
				: null,
			incoming: this.#requests
				.filter((r) => r.recipientSlug === viewerSlug && r.status === 'Pending')
				.map((r) => ({
					id: r.id,
					senderSlug: r.senderSlug,
					canAccept: canSwap(pairs, r.senderSlug, viewerSlug)
				})),
			swappedWithSlug: swapped
				? swapped.senderSlug === viewerSlug
					? swapped.recipientSlug
					: swapped.senderSlug
				: null
		};
	}

	async ask(viewerSlug: string, recipientSlug: string): Promise<void> {
		const mine = await this.getMine(viewerSlug);
		if (!mine.canAsk.includes(recipientSlug)) {
			throw refusal(409, 'Swaps are only between people in this draw.');
		}
		if (mine.outgoing && !mine.outgoing.wasDeclined) {
			throw refusal(409, 'You already have a request waiting. Cancel it first.');
		}
		if (mine.incoming.some((request) => request.senderSlug === recipientSlug)) {
			throw refusal(409, 'They already asked you. Answer their request instead.');
		}
		this.#requests = [
			...this.#requests.filter((r) => r.senderSlug !== viewerSlug),
			{ id: newId(), senderSlug: viewerSlug, recipientSlug, status: 'Pending' }
		];
		this.#santa.announceChange();
	}

	async accept(viewerSlug: string, requestId: string): Promise<void> {
		const request = this.#waitingFor(viewerSlug, requestId);
		if (!canSwap(this.#santa.pairs, request.senderSlug, viewerSlug)) {
			throw refusal(409, "This swap wouldn't work with the draw, so nothing changed.");
		}
		const swappers = [request.senderSlug, viewerSlug];
		this.#requests = [
			...this.#requests.filter(
				(r) => !swappers.includes(r.senderSlug) && !swappers.includes(r.recipientSlug)
			),
			{ ...request, status: 'Accepted' }
		];
		this.#santa.swap(request.senderSlug, viewerSlug);
	}

	async decline(viewerSlug: string, requestId: string): Promise<void> {
		const request = this.#waitingFor(viewerSlug, requestId);
		this.#requests = this.#requests.map((r) => (r === request ? { ...r, status: 'Declined' } : r));
		this.#santa.announceChange();
	}

	async cancel(viewerSlug: string, requestId: string): Promise<void> {
		this.#requests = this.#requests.filter(
			(r) => r.id !== requestId || r.senderSlug !== viewerSlug || r.status === 'Accepted'
		);
		this.#santa.announceChange();
	}

	#waitingFor(viewerSlug: string, requestId: string): SwapRequest {
		this.#forgetOldDraw();
		const request = this.#requests.find(
			(r) => r.id === requestId && r.recipientSlug === viewerSlug && r.status === 'Pending'
		);
		if (!request) {
			throw refusal(404, 'That request is gone.');
		}
		return request;
	}

	/** Requests were about the old matches, so a new draw clears them. */
	#forgetOldDraw() {
		if (this.#drawNumber !== this.#santa.drawNumber) {
			this.#drawNumber = this.#santa.drawNumber;
			this.#requests = [];
		}
	}
}
