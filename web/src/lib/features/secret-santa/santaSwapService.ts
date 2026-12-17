import type { SantaSwaps } from './santaSwaps.ts';

/**
 * Two friends trading who they buy for: one asks, the other accepts. Every change also counts as a Secret Santa
 * change (`SecretSantaService.onStateChanged`), so pages listen there. With the API, `viewerSlug` is always the
 * signed-in friend, whatever is passed.
 */
export interface SantaSwapService {
	getMine(viewerSlug: string): Promise<SantaSwaps>;
	ask(viewerSlug: string, recipientSlug: string): Promise<void>;
	accept(viewerSlug: string, requestId: string): Promise<void>;
	decline(viewerSlug: string, requestId: string): Promise<void>;
	/** Takes back your own request, or clears it once it was declined. */
	cancel(viewerSlug: string, requestId: string): Promise<void>;
}
