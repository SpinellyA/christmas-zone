import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
import { shortDate, time, type Instant } from '#lib/shared/time/partyTime.ts';
import type { SantaStatus } from './santaStatus.ts';
import type { SecretSantaState } from './secretSantaState.ts';

/** The Secret Santa page's big title, per state. */
export function santaTitleFor(state: SecretSantaState): string {
	switch (state) {
		case 'NotDrawn':
			return 'Write your wishlist';
		case 'Drawn':
			return 'Your Secret Santa';
		default:
			return 'The big reveal';
	}
}

/** The signpost line under the title. */
export function santaSignpostFor(state: SecretSantaState, viewerShortName: string): string {
	return state === 'Revealed'
		? 'Every gift, all the way around'
		: `For ${viewerShortName}'s eyes only`;
}

/**
 * The line about the draw while names aren't drawn yet: when it happens, or why it's held up.
 * The draw date is also when wishlists lock, so it says that too.
 */
export function drawLineFor(status: SantaStatus, now: Instant): string {
	if (status.drawBlockedReason) {
		return status.drawBlockedReason;
	}
	if (now >= status.drawAt) {
		return 'The names are being drawn right now. Your match shows up here in a moment.';
	}
	return `Names are drawn on ${shortDate(status.drawAt)} at ${time(status.drawAt)}. Wishlists lock then, so add yours before.`;
}

export interface SantaKeyDate {
	readonly label: string;
	readonly at: Instant;
}

/** The two dates that matter, in order: the draw (when wishlists lock too), and the exchange. */
export function santaKeyDatesOf(party: PartyDetails, drawAt: Instant): SantaKeyDate[] {
	return [
		{ label: 'Names drawn, wishlists lock', at: drawAt },
		{ label: 'Gift exchange', at: party.exchangeAt }
	];
}
