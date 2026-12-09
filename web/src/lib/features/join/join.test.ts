import { describe, expect, it } from 'vitest';
import { InMemoryParticipantService } from '#lib/features/participants/inMemoryParticipantService.ts';
import { createMemoryStorage, type BrowserStorage } from '#lib/shared/browser/browserStorage.ts';
import { ApiProblem } from '#lib/shared/http/apiProblem.ts';
import { cleanCode, codeBoxState, isCodeComplete } from './codeDigits.ts';
import { InMemoryJoinService } from './inMemoryJoinService.ts';
import { lookUpInvitation } from './invitationLookup.ts';
import type { JoinService } from './joinService.ts';
import { lockoutWait, signInProblem } from './signInProblem.ts';
import { ViewerSession } from './viewerSession.svelte.ts';

describe('Code entry', () => {
	it('keeps digits only, at most six', () => {
		expect(cleanCode('123456')).toBe('123456');
		expect(cleanCode('9a8b7c6d5e4f3')).toBe('987654');
		expect(cleanCode('12')).toBe('12');
	});

	it('takes a pasted code however it was written', () => {
		expect(cleanCode('123 456')).toBe('123456');
		expect(cleanCode('123-456')).toBe('123456');
		expect(cleanCode('Code: 004213\n')).toBe('004213');
	});

	it('a code is complete at exactly six digits, leading zeros included', () => {
		expect(isCodeComplete('00421')).toBe(false);
		expect(isCodeComplete('004213')).toBe(true);
		expect(isCodeComplete('12345a')).toBe(false);
	});

	it('lights up the box you are about to fill', () => {
		expect([0, 1, 2, 3, 4, 5].map((index) => codeBoxState('123', index))).toEqual([
			'filled',
			'filled',
			'filled',
			'next',
			'empty',
			'empty'
		]);
	});
});

describe('InMemoryJoinService (mock data)', () => {
	const setUp = () => {
		const participants = new InMemoryParticipantService();
		return { participants, join: new InMemoryJoinService(participants, () => 1_000) };
	};

	it('greets the owner of a demo invite link, and nobody for an unknown one', async () => {
		const { join } = setUp();

		expect(await join.getInvitation('demo-kai')).toEqual({
			tag: 'KaiWave',
			photoUrl: null,
			status: 'Invited'
		});
		expect(await join.getInvitation('not-a-real-link')).toBeNull();
	});

	it('any six digits join through a link, and the invited person is then officially in', async () => {
		const { join, participants } = setUp();
		let changes = 0;
		participants.onChanged(() => changes++);

		const result = await join.joinWithCode('demo-kai', '000000');

		expect(result).toMatchObject({ outcome: 'signed-in', isHost: false, session: null });
		expect(await participants.getBySlug('kai')).toMatchObject({ status: 'Joined', joinedAt: 1_000 });
		expect(changes).toBe(1);
	});

	it('a short code or an unknown link is refused', async () => {
		const { join } = setUp();

		expect(await join.joinWithCode('demo-kai', '123')).toEqual({ outcome: 'wrong-code' });
		expect(await join.joinWithCode('nope', '123456')).toEqual({ outcome: 'unknown-invite' });
	});

	it('signs back in with any demo tag (any casing) and any six digits; the demo Host is AndiNorth', async () => {
		const { join } = setUp();

		expect(await join.signIn('andinorth', '123456')).toMatchObject({
			outcome: 'signed-in',
			isHost: true,
			viewer: { slug: 'andi' }
		});
		expect(await join.signIn('Nobody', '123456')).toEqual({ outcome: 'wrong-code' });
	});
});

describe('signInProblem', () => {
	it('explains a wrong code by the way in, a lockout with its wait, and a dead link', () => {
		expect(signInProblem({ outcome: 'wrong-code' }, 'invite')).toMatch(/code didn't match/);
		expect(signInProblem({ outcome: 'wrong-code' }, 'tag')).toMatch(/tag and code don't match/);
		expect(signInProblem({ outcome: 'locked-out', retryAfterSeconds: 840 }, 'tag')).toBe(
			'Too many wrong codes. Try again in 14 minutes, or ask the Host.'
		);
		expect(signInProblem({ outcome: 'unknown-invite' }, 'invite')).toMatch(/doesn't work any more/);
		expect(
			signInProblem({ outcome: 'signed-in', viewer: null!, isHost: false, session: null }, 'tag')
		).toBeNull();
	});

	it('rounds the wait up to whole minutes, and copes when the API gave none', () => {
		expect(lockoutWait(1)).toBe('1 minute');
		expect(lockoutWait(60)).toBe('1 minute');
		expect(lockoutWait(61)).toBe('2 minutes');
		expect(lockoutWait(null)).toBe('a few minutes');
	});
});

describe('lookUpInvitation', () => {
	const joinThat = (getInvitation: JoinService['getInvitation']): JoinService => ({
		getInvitation,
		joinWithCode: async () => ({ outcome: 'wrong-code' }),
		signIn: async () => ({ outcome: 'wrong-code' })
	});

	it('found, unknown, or a problem to explain', async () => {
		const found = await lookUpInvitation(
			joinThat(async () => ({ tag: 'Kai', photoUrl: null, status: 'Invited' })),
			't'
		);
		const unknown = await lookUpInvitation(
			joinThat(async () => null),
			't'
		);
		const busy = await lookUpInvitation(
			joinThat(() => Promise.reject(new ApiProblem(429, [], 'GET failed with 429'))),
			't'
		);
		const offline = await lookUpInvitation(
			joinThat(() => Promise.reject(new TypeError('Failed to fetch'))),
			't'
		);

		expect(found).toMatchObject({ kind: 'found', invitation: { tag: 'Kai' } });
		expect(unknown).toEqual({ kind: 'unknown' });
		expect(busy).toMatchObject({ kind: 'problem', message: expect.stringMatching(/Too many tries/) });
		expect(offline).toMatchObject({ kind: 'problem', message: expect.stringMatching(/Couldn't reach/) });
	});
});

describe('ViewerSession on the mock data', () => {
	const setUp = (storage: BrowserStorage = createMemoryStorage()) => {
		const participants = new InMemoryParticipantService();
		const join = new InMemoryJoinService(participants);
		return { storage, session: new ViewerSession(storage, participants, join) };
	};

	it('restores the saved viewer from storage, and knows the demo Host', async () => {
		const { session } = setUp(createMemoryStorage({ 'tcz.viewer': 'andi' }));

		await session.load();

		expect(session.viewer?.tag).toBe('AndiNorth');
		expect(session.isHost).toBe(true);
		expect(session.isLoaded).toBe(true);
	});

	it('the demo picker signs in, and signing out forgets', async () => {
		const { session, storage } = setUp();
		const mika = (await new InMemoryParticipantService().getBySlug('mika'))!;

		await session.becomeForDemo(mika);
		expect(storage.get('tcz.viewer')).toBe('mika');
		expect(session.isHost).toBe(false);

		await session.signOut();
		expect(session.viewer).toBeNull();
		expect(storage.get('tcz.viewer')).toBeNull();
	});

	it('joining through an invite link signs you in as yourself, now officially in', async () => {
		const { session, storage } = setUp();

		const result = await session.join('demo-lou', '123456');

		expect(result.outcome).toBe('signed-in');
		expect(session.viewer).toMatchObject({ slug: 'lou', status: 'Joined' });
		expect(storage.get('tcz.viewer')).toBe('lou');
	});

	it('signing back in with tag + code', async () => {
		const { session } = setUp();

		await session.signIn('SkyTally', '654321');

		expect(session.viewer?.slug).toBe('sky');
	});

	it('blocked storage behaves as if nobody signed in', async () => {
		const blocked: BrowserStorage = { get: () => null, set: () => {}, remove: () => {} };
		const { session } = setUp(blocked);

		await session.load();

		expect(session.viewer).toBeNull();
		expect(session.isLoaded).toBe(true);
	});
});
