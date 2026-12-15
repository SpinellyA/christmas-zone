import { describe, expect, it } from 'vitest';
import { partySeed } from '#lib/features/party/partySeed.ts';
import { problemMessageOf } from '#lib/shared/http/apiProblem.ts';
import { at } from '#lib/shared/time/partyTime.ts';
import { dateTimeInputOf, instantFromDateTimeInput } from './drawDateInput.ts';
import { InMemoryWishlistService } from './inMemoryWishlistService.ts';
import { drawLineFor, santaKeyDatesOf, santaSignpostFor, santaTitleFor } from './santaPageText.ts';
import type { SantaStatus } from './santaStatus.ts';
import { draftOf, wishlistItemFrom } from './wishlistDraft.ts';

const notDrawn: SantaStatus = {
	state: 'NotDrawn',
	drawAt: at(2026, 12, 9, 20, 0),
	drawBlockedReason: null,
	wishlistsLocked: false
};

describe('the Secret Santa phases', () => {
	it.each([
		['NotDrawn', 'Write your wishlist'],
		['Drawn', "You're buying for…"],
		['Revealed', 'The big reveal']
	] as const)('%s shows "%s"', (state, title) => {
		expect(santaTitleFor(state)).toBe(title);
	});

	it('before the draw: when the names are drawn, and that wishlists lock then', () => {
		expect(drawLineFor(notDrawn, at(2026, 12, 8, 12, 0))).toBe(
			'Names are drawn on Dec 9 at 8:00 PM. Wishlists lock then, so add yours before.'
		);
	});

	it('past the draw time but not drawn (drawing now, or reopened by the Host): wishlists are still open', () => {
		expect(drawLineFor(notDrawn, notDrawn.drawAt)).toMatch(/still change your wishlist/);
	});

	it('a held-up draw says why, in the API words', () => {
		const blocked = { ...notDrawn, drawBlockedReason: 'The draw date has passed, but the draw needs at least 3 people who have joined. It runs as soon as there are 3.' };

		expect(drawLineFor(blocked, at(2026, 12, 10, 0, 0))).toBe(blocked.drawBlockedReason);
	});

	it('the signpost is private until the reveal', () => {
		expect(santaSignpostFor('Drawn', 'Mika')).toBe("For Mika's eyes only");
		expect(santaSignpostFor('Revealed', 'Mika')).toBe('Every gift, all the way around');
	});

	it('two dates: the draw (wishlists lock then) and the exchange; no separate lock date', () => {
		const dates = santaKeyDatesOf(partySeed, notDrawn.drawAt);

		expect(dates.map((date) => date.label)).toEqual(['Names drawn, wishlists lock', 'Gift exchange']);
		expect(dates[1].at).toBe(partySeed.exchangeAt);
	});

	it('the draw date reads and writes as Manila time in the date-and-time field', () => {
		expect(dateTimeInputOf(notDrawn.drawAt)).toBe('2026-12-09T20:00');
		expect(instantFromDateTimeInput('2026-12-09T20:00')).toBe(notDrawn.drawAt);
		expect(instantFromDateTimeInput('tomorrow')).toBeNull();
	});
});

describe('wishlists lock with the draw', () => {
	it('edits work before the draw and are refused after it, in the API words', async () => {
		let locked = false;
		const wishlists = new InMemoryWishlistService(async () => locked);

		await wishlists.add('newcomer', { id: 'mug', title: 'Mug' });
		locked = true;
		const refused = await wishlists.add('newcomer', { id: 'socks', title: 'Socks' }).catch((e: unknown) => e);

		expect(await wishlists.get('newcomer')).toEqual([{ id: 'mug', title: 'Mug' }]);
		expect(problemMessageOf(refused)).toBe('Wishlists are locked. No more edits; happy shopping.');
	});
});

describe('wishlistItemFrom', () => {
	it('trims and drops blank optional fields', () => {
		const item = wishlistItemFrom({ title: ' Wool socks ', note: '  ', priceHint: '~₱300' })!;

		expect(item.title).toBe('Wool socks');
		expect(item).not.toHaveProperty('note');
		expect(item.priceHint).toBe('~₱300');
	});

	it('keeps the id when editing', () => {
		const item = wishlistItemFrom(draftOf({ id: 'abc', title: 'Mug', note: 'Big one' }), 'abc')!;

		expect(item).toEqual({ id: 'abc', title: 'Mug', note: 'Big one' });
	});

	it('needs a title', () => {
		expect(wishlistItemFrom({ title: '  ', note: 'x', priceHint: '' })).toBeNull();
	});
});
