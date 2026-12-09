import { describe, expect, it } from 'vitest';
import { followGuestList } from './followGuestList.ts';
import { splitGuestList } from './guestListSplit.ts';
import { InMemoryParticipantService } from './inMemoryParticipantService.ts';
import type { Participant } from './participant.ts';
import { hasJoined } from './participant.ts';
import { participantSeed } from './participantSeed.ts';

describe('The demo guest list (mock data)', () => {
	it('has twelve friends who are in and two who are invited, with unique slugs and tags, and no photos', async () => {
		const everyone = await new InMemoryParticipantService().getAll();

		expect(everyone.filter(hasJoined)).toHaveLength(12);
		expect(everyone.filter((person) => !hasJoined(person)).map((p) => p.slug)).toEqual([
			'kai',
			'lou'
		]);
		expect(new Set(everyone.map((p) => p.slug)).size).toBe(everyone.length);
		expect(new Set(everyone.map((p) => p.tag.toLowerCase())).size).toBe(everyone.length);
		expect(everyone.every((person) => person.photoUrl === null)).toBe(true);
	});

	it('finds people by slug, by invite link and by tag (any casing)', async () => {
		const service = new InMemoryParticipantService();

		expect((await service.getBySlug('mika'))?.fullName).toBe('Mock Mika');
		expect(service.findByToken('demo-kai')?.tag).toBe('KaiWave');
		expect(service.findByTag('  mikaelf ')?.slug).toBe('mika');
		expect(service.findByToken('not-a-real-link')).toBeNull();
	});

	it('says when the list changes', async () => {
		const service = new InMemoryParticipantService();
		let changes = 0;
		service.onChanged(() => changes++);
		const kai = (await service.getBySlug('kai'))!;

		service.update({ ...kai, status: 'Joined', joinedAt: 1 });
		service.remove('lou');

		expect(changes).toBe(2);
		expect((await service.getAll()).map((p) => p.slug)).not.toContain('lou');
	});
});

describe('splitGuestList', () => {
	it('puts the officially-in first and the invited apart, each in invite order', () => {
		const { joined, invited } = splitGuestList(participantSeed);

		expect(joined.map((p) => p.slug).slice(0, 3)).toEqual(['andi', 'bea', 'dana']);
		expect(joined.every(hasJoined)).toBe(true);
		expect(invited.map((p) => p.slug)).toEqual(['kai', 'lou']);
	});

	it('an empty list splits into two empty parts', () => {
		expect(splitGuestList([])).toEqual({ joined: [], invited: [] });
	});
});

describe('followGuestList', () => {
	const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

	it('reads the list again when it changes, and straight away when asked', async () => {
		const service = new InMemoryParticipantService();
		const seen: (readonly Participant[])[] = [];

		const stop = followGuestList(service, (people) => seen.push(people), { refreshNow: true });
		await settle();
		service.remove('lou');
		await settle();
		stop();
		service.remove('kai');
		await settle();

		expect(seen.map((people) => people.length)).toEqual([14, 13]);
	});

	it('keeps what it has when a read fails', async () => {
		const failing = {
			getAll: () => Promise.reject(new Error('offline')),
			getBySlug: async () => null,
			onChanged: () => () => {}
		};
		const seen: unknown[] = [];

		followGuestList(failing, (people) => seen.push(people), { refreshNow: true });
		await settle();

		expect(seen).toEqual([]);
	});
});
