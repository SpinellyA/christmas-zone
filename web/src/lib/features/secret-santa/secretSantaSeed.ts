import type { SantaPairing } from './santaPairing.ts';

function pair(giverSlug: string, receiverSlug: string): SantaPairing {
	return { giverSlug, receiverSlug };
}

/**
 * The fixed mock draw (giver → receiver). Mika's match is Sky.
 * It is one single ring through all twelve friends:
 * Andi → Pia → Bea → Dex → Dana → Toni → Mika → Sky → Drew → Faye → Sam → Tala → back to Andi.
 * (VISION.md's list had Sky → Andi and Tala → Drew, which split it into two loops of 8 and 4.)
 */
export const secretSantaSeed: readonly SantaPairing[] = [
	pair('andi', 'pia'),
	pair('bea', 'dex'),
	pair('dana', 'toni'),
	pair('drew', 'faye'),
	pair('faye', 'sam'),
	pair('mika', 'sky'),
	pair('pia', 'bea'),
	pair('sam', 'tala'),
	pair('sky', 'drew'),
	pair('tala', 'andi'),
	pair('toni', 'mika'),
	pair('dex', 'dana')
];
