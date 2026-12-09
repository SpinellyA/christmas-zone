import type { PartyDetails } from './partyDetails.ts';
import type { PartyService } from './partyService.ts';

/**
 * The party details as they are now, kept current: when the Host moves the party (or the draw date), every open page
 * hears it (live `PartyChanged` with the API, the mock service's own event otherwise) and the countdown, the city's
 * build and the program follow. Pages read `liveParty.or(data.party)`: the loaded details until a fresher copy arrives.
 */
export class LiveParty {
	current: PartyDetails | null = $state(null);
	readonly #service: PartyService;
	#isFollowing = false;

	constructor(service: PartyService) {
		this.#service = service;
	}

	/** Starts listening for changes. Safe to call more than once; the root layout calls it in the browser. */
	follow(): void {
		if (this.#isFollowing) {
			return;
		}
		this.#isFollowing = true;
		this.#service.onChanged(() => void this.refresh());
	}

	async refresh(): Promise<void> {
		this.current = await this.#service.getDetails();
	}

	/** A Host write answered with the new details: use them straight away. */
	set(details: PartyDetails): void {
		this.current = details;
	}

	/** The freshest details: the live copy once there is one, otherwise what the page loaded. */
	or(loaded: PartyDetails): PartyDetails {
		return this.current ?? loaded;
	}
}
