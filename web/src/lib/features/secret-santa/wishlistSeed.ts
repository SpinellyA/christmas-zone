import { newId } from '#lib/shared/ids/newId.ts';
import type { WishlistItem } from './wishlistItem.ts';

function item(title: string, note?: string, priceHint?: string): WishlistItem {
	return { id: newId(), title, note, priceHint };
}

/** A fresh, editable copy of everyone's wishlist. */
export function createWishlistSeed(): Map<string, WishlistItem[]> {
	return new Map([
		[
			'sky',
			[
				item('Fuzzy winter socks', 'The thicker the better', '~₱300'),
				item('A puzzle book', 'Logic puzzles, not crosswords', '~₱400'),
				item('Hot chocolate sampler', undefined, '~₱500'),
				item('Desk plant, small', undefined, '~₱350')
			]
		],
		[
			'mika',
			[
				item('Mini instant-camera film pack', undefined, '~₱800'),
				item('Glow-in-the-dark star stickers', undefined, '~₱200'),
				item('Any good mystery novel', 'Surprise me')
			]
		],
		['andi', [item('Board game expansion', 'Ask Sam which one'), item('Coaster set')]],
		['bea', [item('Warm-white fairy lights'), item('Washi tape set')]],
		['dana', [item('Pocket stopwatch'), item('Space-themed mug')]],
		['drew', [item('Cookie cutter set'), item('Fancy sea salt')]],
		['faye', [item('Film roll (any ISO)'), item('Camera strap')]],
		['pia', [item('Wired earphones', 'The cheap reliable kind'), item('Vinyl-style coaster')]],
		['sam', [item('Deck of cards with a weird design'), item('Tiny trophy')]],
		['tala', [item('Noise-maker party horn'), item('Scrunchies')]],
		['toni', [item('Comic book'), item('Gift-wrap kit')]],
		['dex', [item('Scarf', 'I know, I know'), item('Lip balm')]]
	]);
}
