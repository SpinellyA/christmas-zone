import { describe, expect, it } from 'vitest';
import { areAwardsUnsealed } from '#lib/features/awards/awardsSeal.ts';
import { partyNightAt } from '#lib/features/party/partyNight.ts';
import { partySeed } from '#lib/features/party/partySeed.ts';
import { participantSeed } from '#lib/features/participants/participantSeed.ts';
import { peopleBySlug } from '#lib/features/participants/peopleBySlug.ts';
import { canMarkPlayed, canRequest, hasVoted } from '#lib/features/playlist/playlistPermissions.ts';
import { createSongRequestSeed } from '#lib/features/playlist/songRequestSeed.ts';
import { sectionIdOf } from './sectionId.ts';

describe('Small rules behind the private pages', () => {
	it('info section ids are url-safe', () => {
		expect(sectionIdOf('What to bring')).toBe('info-what-to-bring');
		expect(sectionIdOf('Info & FAQ!')).toBe('info-info-faq');
	});

	it('the awards unseal at 11:30\u00a0PM by the party clock', () => {
		expect(areAwardsUnsealed(partyNightAt(23, 29), partySeed)).toBe(false);
		expect(areAwardsUnsealed(partyNightAt(23, 30), partySeed)).toBe(true);
	});

	it('only the Host marks songs as played (there is no DJ any more)', () => {
		expect(canMarkPlayed(true)).toBe(true);
		expect(canMarkPlayed(false)).toBe(false);
	});

	it('knows whose heart is on which song', () => {
		const deckTheHalls = createSongRequestSeed()[0];

		expect(hasVoted(deckTheHalls, 'bea')).toBe(true);
		expect(hasVoted(deckTheHalls, 'mika')).toBe(false);
		expect(hasVoted(deckTheHalls, null)).toBe(false);
	});

	it('a song request needs a title and an artist', () => {
		expect(canRequest('Last Christmas', 'Wham!')).toBe(true);
		expect(canRequest('Last Christmas', ' ')).toBe(false);
	});

	it('looks people up by slug', () => {
		expect(peopleBySlug(participantSeed).get('sky')?.tag).toBe('SkyTally');
	});
});
