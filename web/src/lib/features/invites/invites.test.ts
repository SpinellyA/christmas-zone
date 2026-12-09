import { describe, expect, it } from 'vitest';
import { glowPalette } from '#lib/features/participants/glowPalette.ts';
import { InMemoryParticipantService } from '#lib/features/participants/inMemoryParticipantService.ts';
import { ApiProblem } from '#lib/shared/http/apiProblem.ts';
import { revealMessage, revealNewCode, revealNewInvite, revealNewLink } from './codeReveal.ts';
import { demoInviteCode } from './demoInviteCode.ts';
import { InMemoryAdminInviteService } from './inMemoryAdminInviteService.ts';
import { fullNameProblem, tagProblem, tidyTag } from './inviteForm.ts';
import { checkInviteForm, inviteFormErrorsFrom } from './inviteFormErrors.ts';
import { inviteLinkFor, inviteMessageFor } from './inviteLink.ts';
import type { InviteSummary } from './inviteSummary.ts';
import { OneTimeReveal } from './oneTimeReveal.svelte.ts';
import { MAX_PHOTO_BYTES, photoFileProblem } from './photoFile.ts';
import { slugFromTag } from './slugFromTag.ts';

const ORIGIN = 'https://tcz.example';

describe('The invite form checks', () => {
	it('tidies a tag like the API, and holds it to the same rule', () => {
		expect(tidyTag('  Mika   the  Elf ')).toBe('Mika the Elf');
		expect(tagProblem('Mika_2.0-x')).toBeNull();
		expect(tagProblem('Ñiño')).toBeNull();
		expect(tagProblem('')).toMatch(/Give them a tag/);
		expect(tagProblem('M')).toMatch(/2 to 20 characters/);
		expect(tagProblem('...')).toMatch(/at least one letter or digit/);
		expect(tagProblem('mika!')).toMatch(/letters, digits, spaces/);
		expect(tagProblem('x'.repeat(21))).not.toBeNull();
	});

	it('needs a full name of up to 60 characters', () => {
		expect(fullNameProblem('Mock Mika')).toBeNull();
		expect(fullNameProblem('   ')).not.toBeNull();
		expect(fullNameProblem('x'.repeat(61))).not.toBeNull();
	});

	it('takes JPEG, PNG or WebP up to 8 MB, and says so about HEIC', () => {
		const file = (name: string, type: string, size = 1000) => ({ name, type, size });

		expect(photoFileProblem(file('me.jpg', 'image/jpeg'))).toBeNull();
		expect(photoFileProblem(file('me.webp', 'image/webp', MAX_PHOTO_BYTES))).toBeNull();
		expect(photoFileProblem(file('IMG_0001.HEIC', ''))).toMatch(/HEIC photos aren't supported/);
		expect(photoFileProblem(file('me.heic', 'image/heic'))).toMatch(/HEIC/);
		expect(photoFileProblem(file('me.gif', 'image/gif'))).toMatch(/JPEG, PNG or WebP/);
		expect(photoFileProblem(file('me.png', 'image/png', MAX_PHOTO_BYTES + 1))).toMatch(/over 8 MB/);
		expect(photoFileProblem(file('me.png', 'image/png', 0))).toMatch(/empty/);
	});

	it('checks the whole form at once, field by field', () => {
		expect(checkInviteForm({ tag: 'Kai', fullName: 'Kiosk Kai', photo: null, color: null })).toEqual({});
		expect(checkInviteForm({ tag: '', fullName: '', photo: null, color: null })).toEqual({
			tag: expect.any(String),
			fullName: expect.any(String)
		});
	});

	it("a refusal that isn't from the API is a general problem", () => {
		expect(inviteFormErrorsFrom(new TypeError('Failed to fetch'))).toEqual({
			general: "Couldn't reach the party server. Check your connection and try again."
		});
		expect(inviteFormErrorsFrom(new ApiProblem(403, [], 'nope'))).toEqual({
			general: "That's not yours to change."
		});
	});
});

describe('Slugs and links', () => {
	it('makes a slug from a tag, with a number when it is taken', () => {
		const taken = new Set(['mika-the-elf']);

		expect(slugFromTag('Mika the Elf', (slug) => taken.has(slug))).toBe('mika-the-elf-2');
		expect(slugFromTag('Ñiño', () => false)).toBe('nino');
		expect(slugFromTag('...', () => false)).toBe('guest');
	});

	it('builds the full invite link and the message to paste', () => {
		const link = inviteLinkFor(`${ORIGIN}/`, '/invite/k7m2');

		expect(link).toBe('https://tcz.example/invite/k7m2');
		expect(inviteMessageFor('Kai', link, '004213')).toBe(
			"Hey Kai! You're invited to TheChristmasZone 🎄\nLink: https://tcz.example/invite/k7m2\nCode: 004213"
		);
	});

	it('a demo code is always six digits', () => {
		expect(demoInviteCode(() => 0)).toBe('000000');
		expect(demoInviteCode(() => 0.0042131)).toBe('004213');
		expect(demoInviteCode(() => 0.9999999)).toMatch(/^\d{6}$/);
	});
});

describe('The one-time reveal', () => {
	const kai: InviteSummary = {
		slug: 'kai',
		tag: 'Kai',
		fullName: 'Kiosk Kai',
		photoUrl: null,
		status: 'Invited',
		invitedAt: 0,
		joinedAt: null,
		isHost: false,
		linkPath: '/invite/old',
		color: '#d65cff'
	};

	it('shows the new code with the full link and a message', () => {
		const reveal = revealNewInvite(
			{ person: { ...kai, joinedAt: null, livesAtHouse: false, location: null }, linkPath: '/invite/k7m2', code: '004213' },
			ORIGIN
		);

		expect(reveal).toEqual({
			kind: 'new-invite',
			slug: 'kai',
			tag: 'Kai',
			link: 'https://tcz.example/invite/k7m2',
			code: '004213'
		});
		expect(revealMessage(reveal)).toContain('Code: 004213');
	});

	it('a new code keeps their link; a new link has no code to show', () => {
		const newCode = revealNewCode(kai, { slug: 'kai', code: '771204' }, ORIGIN);
		const newLink = revealNewLink(kai, { slug: 'kai', linkPath: '/invite/fresh' }, ORIGIN);

		expect(newCode).toMatchObject({ link: 'https://tcz.example/invite/old', code: '771204' });
		expect(newLink).toMatchObject({ link: 'https://tcz.example/invite/fresh', code: null });
		expect(revealMessage(newLink)).toMatch(/code is the same as before/);
		expect(revealMessage(newLink)).not.toMatch(/Code:/);
	});

	it('holds one reveal at a time, and forgets it for good once put away', () => {
		const once = new OneTimeReveal();
		const first = revealNewCode(kai, { slug: 'kai', code: '111111' }, ORIGIN);
		const second = revealNewCode({ ...kai, slug: 'lou', tag: 'Lou' }, { slug: 'lou', code: '222222' }, ORIGIN);

		once.show(first);
		once.show(second);
		expect(once.current?.code).toBe('222222');

		once.forget('kai');
		expect(once.current?.slug).toBe('lou');

		once.dismiss();
		expect(once.current).toBeNull();
	});
});

describe('InMemoryAdminInviteService (the demo)', () => {
	const setUp = () => {
		const participants = new InMemoryParticipantService();
		return { participants, invites: new InMemoryAdminInviteService(participants, () => 5_000) };
	};

	it('lists everyone with the demo Host marked', async () => {
		const { invites } = setUp();

		const everyone = await invites.list();

		expect(everyone).toHaveLength(14);
		expect(everyone.find((person) => person.isHost)?.slug).toBe('andi');
		expect(everyone.find((person) => person.slug === 'kai')).toMatchObject({
			status: 'Invited',
			linkPath: '/invite/demo-kai'
		});
	});

	it('a new invite gets a fake 6-digit code and a link that works on the invite page', async () => {
		const { invites, participants } = setUp();

		const invite = await invites.create({ tag: ' Nova  Star ', fullName: 'Nova Star', photo: null, color: null });

		expect(invite.code).toMatch(/^\d{6}$/);
		expect(invite.person).toMatchObject({ slug: 'nova-star', tag: 'Nova Star', status: 'Invited' });
		const token = invite.linkPath.replace('/invite/', '');
		expect(participants.findByToken(token)?.slug).toBe('nova-star');
		expect((await invites.list()).at(-1)).toMatchObject({ slug: 'nova-star', invitedAt: 5_000 });
	});

	it('refuses a taken tag (any casing) like the API: 409', async () => {
		const { invites } = setUp();

		const error = await invites
			.create({ tag: 'mikaelf', fullName: 'Someone', photo: null, color: null })
			.catch((e: unknown) => e);

		expect(error).toBeInstanceOf(ApiProblem);
		expect(inviteFormErrorsFrom(error)).toEqual({
			tag: 'That tag is already taken. Pick another one.'
		});
	});

	it('edits keep the slug; a person may keep their own tag', async () => {
		const { invites } = setUp();

		const kai = await invites.edit('kai', { tag: 'KaiWave', fullName: 'Kai Wave', photo: null, color: null });

		expect(kai).toMatchObject({ slug: 'kai', tag: 'KaiWave', fullName: 'Kai Wave' });
	});

	it('a new invite without a colour gets a palette colour nobody has yet', async () => {
		const { invites, participants } = setUp();
		const taken = (await participants.getAll()).map((person) => person.color);

		const invite = await invites.create({ tag: 'Nova', fullName: 'Nova Star', photo: null, color: null });

		expect(glowPalette.map((swatch) => swatch.hex)).toContain(invite.person.color);
		expect(taken).not.toContain(invite.person.color);
	});

	it('the Host can pick a colour; a dark one is brightened, and an edit without one keeps it', async () => {
		const { invites } = setUp();

		const invite = await invites.create({ tag: 'Nova', fullName: 'Nova Star', photo: null, color: '#101010' });
		const recoloured = await invites.edit('kai', { tag: 'KaiWave', fullName: 'Kai', photo: null, color: '#B7A6FF' });
		const kept = await invites.edit('kai', { tag: 'KaiWave', fullName: 'Kai', photo: null, color: null });

		expect(invite.person.color).toBe('#5a5a5a');
		expect(recoloured.color).toBe('#b7a6ff');
		expect(kept.color).toBe('#b7a6ff');
	});

	it('a colour that is not #rrggbb is a form problem under the colour', () => {
		expect(checkInviteForm({ tag: 'Kai', fullName: 'Kai', photo: null, color: 'blue' })).toEqual({
			color: 'A colour is # and six hex digits, like #4c9bff.'
		});
	});

	it('a new link replaces the old one', async () => {
		const { invites, participants } = setUp();

		const { linkPath } = await invites.reissueLink('kai');

		expect(participants.findByToken('demo-kai')).toBeNull();
		expect(participants.findByToken(linkPath.replace('/invite/', ''))?.slug).toBe('kai');
	});

	it('takes back an unused invite, but not someone who has joined', async () => {
		const { invites } = setUp();

		await invites.remove('lou');
		const refused = await invites.remove('mika').catch((e: unknown) => e);

		expect((await invites.list()).map((p) => p.slug)).not.toContain('lou');
		expect(refused).toBeInstanceOf(ApiProblem);
		expect((refused as ApiProblem).status).toBe(409);
	});
});
