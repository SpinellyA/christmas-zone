/**
 * The app-wide reactive state, shared by every page: the ticking party clock, the party details as they are now,
 * who's signed in, the Secret Santa reveal memory and the toasts. Components import these and read them like plain values.
 */
import { browser } from '$app/env';
import { goto } from '$app/navigation';
import { LiveClock } from '#lib/features/clock/liveClock.svelte.ts';
import { ViewerSession } from '#lib/features/join/viewerSession.svelte.ts';
import { LiveParty } from '#lib/features/party/liveParty.svelte.ts';
import { SantaRevealMemory } from '#lib/features/secret-santa/santaRevealMemory.svelte.ts';
import { localBrowserStorage } from '#lib/shared/browser/browserStorage.ts';
import { Toasts } from '#lib/shared/ui/toasts.svelte.ts';
import {
	joinService,
	participantService,
	partyClock,
	partyService,
	sessionTokens
} from './services.ts';

export const liveClock = new LiveClock(partyClock);
/** The party's details, kept current when the Host moves the dates (pages read `liveParty.or(data.party)`). */
export const liveParty = new LiveParty(partyService);
export const viewerSession = new ViewerSession(
	localBrowserStorage,
	participantService,
	joinService,
	sessionTokens
);
export const santaRevealMemory = new SantaRevealMemory();
export const toasts = new Toasts();

// The API refused a read (401): the session is missing, expired or no longer valid. The viewer session
// has already forgotten who you were; send you to /join to sign in again with your tag + code.
sessionTokens?.onRejected(() => {
	if (browser) {
		goto('/join', { replace: true });
	}
});
