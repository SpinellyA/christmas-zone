import { describe, expect, it } from 'vitest';
import { ApiClient } from '#lib/shared/http/apiClient.ts';
import { fakeFetch } from '#lib/shared/http/fakeFetch.ts';
import { canRemoveIdea, hasHearted } from './activityIdea.ts';
import { activityIdeaSeed } from './activityIdeaSeed.ts';
import { HttpActivityIdeaService } from './httpActivityIdeaService.ts';
import { InMemoryActivityIdeaService } from './inMemoryActivityIdeaService.ts';

const werewolf = activityIdeaSeed[0]; // Bea's, hearted by Bea, Dex and Tala

describe('activity idea rules', () => {
	it('knows whose heart is on an idea', () => {
		expect(hasHearted(werewolf, 'dex')).toBe(true);
		expect(hasHearted(werewolf, 'mika')).toBe(false);
		expect(hasHearted(werewolf, null)).toBe(false);
	});

	it('only its author or the Host removes an idea', () => {
		expect(canRemoveIdea(werewolf, 'bea', false)).toBe(true);
		expect(canRemoveIdea(werewolf, 'andi', true)).toBe(true);
		expect(canRemoveIdea(werewolf, 'mika', false)).toBe(false);
	});
});

describe('InMemoryActivityIdeaService', () => {
	it('a new idea starts with its author’s heart, and hearts lift it up the pool', async () => {
		const service = new InMemoryActivityIdeaService();
		await service.suggest({ title: ' Karaoke ', kind: 'Event', details: ' ' }, 'mika');
		const karaoke = (await service.getPool()).at(-1)!;

		expect(karaoke).toMatchObject({ title: 'Karaoke', details: '', voterSlugs: ['mika'] });

		for (const friend of ['bea', 'dex', 'sky', 'sky']) {
			await service.setHeart(karaoke.id, true, friend);
		}
		expect((await service.getPool())[0]).toMatchObject({ id: karaoke.id, voterSlugs: ['mika', 'bea', 'dex', 'sky'] });

		await service.setHeart(karaoke.id, false, 'sky');
		await service.remove(werewolf.id);
		expect((await service.getPool()).map((idea) => idea.voterSlugs.length)).toEqual([3, 2]);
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

		await service.suggest({ title: ' Karaoke ', kind: 'Event', details: '' }, 'mika');
		await service.setHeart('i1', true, 'mika');
		await service.setHeart('i1', false, 'mika');
		await service.remove('i1');

		expect(fetch.requests.map((r) => `${r.method} ${new URL(r.url).pathname}`)).toEqual([
			'POST /api/activity-ideas',
			'PUT /api/activity-ideas/i1/vote',
			'DELETE /api/activity-ideas/i1/vote',
			'DELETE /api/activity-ideas/i1'
		]);
		expect(fetch.requests[0].body).toEqual({ title: 'Karaoke', kind: 'Event', details: '' });
		expect(changes).toBe(4);
	});
});
