import { describe, expect, it } from 'vitest';
import { InMemorySongRequestService } from '#lib/features/playlist/inMemorySongRequestService.ts';
import { votesFor } from '#lib/features/playlist/songRequest.ts';

describe('Extras (song requests)', () => {
	it('song votes toggle and the queue sorts by votes', async () => {
		const songs = new InMemorySongRequestService();
		await songs.request('Let It Snow', 'Traditional', 'mika');
		const request = (await songs.getQueue()).find((s) => s.title === 'Let It Snow')!;
		const find = async () => (await songs.getQueue()).find((s) => s.id === request.id)!;

		await songs.toggleVote(request.id, 'sky');
		const voted = await find();
		await songs.toggleVote(request.id, 'sky');
		const unvoted = await find();

		expect(votesFor(voted)).toBe(2);
		expect(votesFor(unvoted)).toBe(1);
		const queue = await songs.getQueue();
		expect(queue.at(-1)!.isPlayed).toBe(true);
		expect(queue[0].title).toBe('Deck the Halls');
	});
});
