import { describe, expect, it } from 'vitest';
import { InMemorySongRequestService } from '#lib/features/playlist/inMemorySongRequestService.ts';
import { InMemoryPotluckService } from './inMemoryPotluckService.ts';

const mika = { slug: 'mika', isHost: false };

describe('the mock potluck and song services tell their pages about changes', () => {
	it('opening, claiming, changing and releasing a seat each raise onSeatsChanged', async () => {
		const potluck = new InMemoryPotluckService();
		let changes = 0;
		potluck.onSeatsChanged(() => changes++);

		const seat = await potluck.openSeat({ category: 'Sides', label: 'Lumpia', price: 600 }, mika);
		await potluck.claim(seat.id, { waive: false, price: null }, mika);
		await potluck.updateClaim(seat.id, { waive: true, price: 550 }, mika);
		await potluck.release(seat.id, mika);

		expect(changes).toBe(4);
	});

	it('requesting, hearting and playing a song raise onQueueChanged', async () => {
		const songs = new InMemorySongRequestService();
		let changes = 0;
		songs.onQueueChanged(() => changes++);

		await songs.request({ title: 'Let It Snow', artist: 'Traditional', isAnonymous: false }, 'mika');
		const [first] = await songs.getQueue('mika');
		await songs.toggleVote(first.id, 'sky');
		await songs.markPlayed(first.id);

		expect(changes).toBe(3);
	});
});
