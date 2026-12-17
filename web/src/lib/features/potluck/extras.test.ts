import { describe, expect, it } from 'vitest';
import { InMemorySongRequestService } from '#lib/features/playlist/inMemorySongRequestService.ts';

describe('Extras (song requests)', () => {
	it('song votes toggle and the queue sorts by votes', async () => {
		const songs = new InMemorySongRequestService();
		await songs.request({ title: 'Let It Snow', artist: 'Traditional', isAnonymous: false }, 'mika');
		const request = (await songs.getQueue('sky')).find((s) => s.title === 'Let It Snow')!;
		const find = async () => (await songs.getQueue('sky')).find((s) => s.id === request.id)!;

		await songs.toggleVote(request.id, 'sky');
		const voted = await find();
		await songs.toggleVote(request.id, 'sky');
		const unvoted = await find();

		expect(voted).toMatchObject({ hearts: 2, isHearted: true, requestedBySlug: 'mika', isMine: false });
		expect(unvoted).toMatchObject({ hearts: 1, isHearted: false });
		const queue = await songs.getQueue('sky');
		expect(queue.at(-1)!.isPlayed).toBe(true);
		expect(queue[0].title).toBe('Deck the Halls');
	});

	it('an anonymous song names nobody, and only the one who asked knows it is theirs', async () => {
		const songs = new InMemorySongRequestService();
		await songs.request({ title: 'Let It Snow', artist: 'Traditional', isAnonymous: true }, 'mika');
		const seenBy = async (slug: string) => (await songs.getQueue(slug)).find((s) => s.title === 'Let It Snow')!;

		expect(await seenBy('mika')).toMatchObject({ requestedBySlug: null, isMine: true });
		expect(await seenBy('andi')).toMatchObject({ requestedBySlug: null, isMine: false, hearts: 1 });
		expect(JSON.stringify(await seenBy('andi'))).not.toContain('mika');
	});
});
