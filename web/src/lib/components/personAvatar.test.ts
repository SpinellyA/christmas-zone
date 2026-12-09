import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { shownPhotoUrl } from '#lib/features/participants/avatarPhoto.ts';
import type { Participant } from '#lib/features/participants/participant.ts';
import PersonAvatar from './PersonAvatar.svelte';

const mika: Participant = {
	slug: 'mika',
	tag: 'Mika',
	fullName: 'Mika Reyes',
	photoUrl: null,
	status: 'Joined',
	joinedAt: null,
	color: '#33d6f0',
	livesAtHouse: false,
	location: null
};

function avatarHtml(person: Participant, lit = false): string {
	return render(PersonAvatar, { props: { person, lit } }).body;
}

describe('PersonAvatar', () => {
	it('shows their photo, named by their tag, when they have one', () => {
		const html = avatarHtml({ ...mika, photoUrl: '/photos/mika.webp' });

		expect(html).toContain('src="/photos/mika.webp"');
		expect(html).toContain('alt="Mika"');
		expect(html).not.toContain('default-pfp');
		expect(html).not.toContain('person-avatar--default');
	});

	it('shows the standard default PFP, named by their tag, when there is no photo', () => {
		const html = avatarHtml(mika);

		expect(html).not.toContain('<img');
		expect(html).toContain('default-pfp');
		expect(html).toContain('person-avatar--default');
		expect(html).toContain('role="img"');
		expect(html).toContain('aria-label="Mika"');
	});

	it('gives everyone without a photo the very same picture, tinted only by their colour', () => {
		const other = { ...mika, slug: 'sky', tag: 'Sky', color: '#ff4d5e' };
		const picture = (html: string) => html.slice(html.indexOf('<rect'), html.indexOf('</svg>'));

		expect(picture(avatarHtml(other))).toBe(picture(avatarHtml(mika)));
	});

	it('glows in their own colour, handed to the ring, halo and default picture as --person-color', () => {
		expect(avatarHtml(mika)).toContain('--person-color: #33d6f0');
		expect(avatarHtml({ ...mika, color: '#FF4D5E' })).toContain('--person-color: #ff4d5e');
	});

	it('scales the glow with the size it is given', () => {
		expect(render(PersonAvatar, { props: { person: mika, size: '96px' } }).body).toContain(
			'--person-size: 96px'
		);
	});

	it('falls back to a neutral ring when the colour is missing or not #rrggbb', () => {
		expect(avatarHtml({ ...mika, color: 'red;}' })).toContain('--person-color: #5d6679');
	});

	it('turns the glow all the way up when lit', () => {
		expect(avatarHtml(mika, true)).toContain('person-avatar--lit');
		expect(avatarHtml(mika)).not.toContain('person-avatar--lit');
	});

	it('marks invited people, who get a faint dashed ring in their colour, no halo and a grey picture', () => {
		const invited = avatarHtml({ ...mika, status: 'Invited' });

		expect(invited).toContain('person-avatar--invited');
		expect(invited).toContain('--person-color: #33d6f0');
		expect(avatarHtml(mika)).not.toContain('person-avatar--invited');
	});
});

describe('shownPhotoUrl', () => {
	it('uses their photo while it loads fine', () => {
		expect(shownPhotoUrl('/photos/mika.webp', null)).toBe('/photos/mika.webp');
	});

	it('falls back to the default once their photo has failed to load', () => {
		expect(shownPhotoUrl('/photos/mika.webp', '/photos/mika.webp')).toBeNull();
	});

	it('tries a new photo even after an older one failed', () => {
		expect(shownPhotoUrl('/photos/mika-2.webp', '/photos/mika.webp')).toBe('/photos/mika-2.webp');
	});

	it('uses the default when there is no photo at all', () => {
		expect(shownPhotoUrl(null, null)).toBeNull();
		expect(shownPhotoUrl('', null)).toBeNull();
	});
});
