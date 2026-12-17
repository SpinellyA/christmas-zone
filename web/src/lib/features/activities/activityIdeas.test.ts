import { describe, expect, it } from 'vitest';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import { canRemoveIdea } from './activityIdea.ts';
import { activityIdeaSeed } from './activityIdeaSeed.ts';
import { HttpActivityIdeaService } from './httpActivityIdeaService.ts';
import { InMemoryActivityIdeaService } from './inMemoryActivityIdeaService.ts';

const karaoke = { title: ' Karaoke ', kind: 'Event', details: ' ', isAnonymous: false } as const;

describe('InMemoryActivityIdeaService', () => {
	it('a new idea starts with its author’s heart, and hearts lift it up the pool', async () => {
		const service = new InMemoryActivityIdeaService();
		await service.suggest(karaoke, 'mika');
		const added = (await service.getPool('mika')).at(-1)!;

		expect(added).toMatchObject({ title: 'Karaoke', details: '', suggestedBySlug: 'mika', hearts: 1, isHearted: true });

		for (const friend of ['bea', 'dex', 'sky', 'sky']) {
			await service.setHeart(added.id, true, friend);
		}
		expect((await service.getPool('sky'))[0]).toMatchObject({ id: added.id, hearts: 4, isHearted: true });

		await service.setHeart(added.id, false, 'sky');
		await service.remove(activityIdeaSeed[0].id);
		expect((await service.getPool('sky')).map((idea) => idea.hearts)).toEqual([3, 2]);
	});

	it('an anonymous idea names nobody, but its author can still remove it', async () => {
		const service = new InMemoryActivityIdeaService();
		await service.suggest({ ...karaoke, isAnonymous: true }, 'mika');
		const mine = (await service.getPool('mika')).at(-1)!;
		const theirs = (await service.getPool('bea')).at(-1)!;

		expect(theirs).toMatchObject({ suggestedBySlug: null, isMine: false, hearts: 1 });
		expect(JSON.stringify(theirs)).not.toContain('mika');
		expect(canRemoveIdea(mine, false)).toBe(true);
		expect(canRemoveIdea(theirs, false)).toBe(false);
		expect(canRemoveIdea(theirs, true)).toBe(true); // the Host
	});
});
describe('HttpActivityIdeaService', () => {
	it('sends each change to its route and tells the page', async () => {
		const fetch = fakeFetch({
			'POST /api/activity-ideas': {},
			'PUT /api/activity-ideas/i1/vote': {},
			'DELETE /api/activity-ideas/i1/vote': {},
			'DELETE /api/activity-ideas/i1': {}
		});
		const service = new HttpActivityIdeaService(new ApiClient('http://localhost:5300', fetch));
		let changes = 0;
		service.onPoolChanged(() => changes++);

		await service.suggest(karaoke, 'mika');
		await service.setHeart('i1', true, 'mika');
		await service.setHeart('i1', false, 'mika');
		await service.remove('i1');

		expect(fetch.requests.map((r) => `${r.method} ${new URL(r.url).pathname}`)).toEqual([
			'POST /api/activity-ideas',
			'PUT /api/activity-ideas/i1/vote',
			'DELETE /api/activity-ideas/i1/vote',
			'DELETE /api/activity-ideas/i1'
		]);
		expect(fetch.requests[0].body).toEqual({ title: 'Karaoke', kind: 'Event', details: '', isAnonymous: false });
		expect(changes).toBe(4);
	});
});
