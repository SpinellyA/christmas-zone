import type { NewCode, NewInvite, NewLink } from './adminInviteService.ts';
import { inviteLinkFor, inviteMessageFor } from './inviteLink.ts';
import type { InviteSummary } from './inviteSummary.ts';

/**
 * What the Host sees once after an invite action: the code (when there's a new one), the full link, and the
 * message to paste. `code` is null for a new link, since the code didn't change and can't be shown again.
 */
export interface CodeReveal {
	readonly kind: 'new-invite' | 'new-code' | 'new-link';
	readonly slug: string;
	readonly tag: string;
	readonly link: string;
	readonly code: string | null;
}

export function revealNewInvite(invite: NewInvite, origin: string): CodeReveal {
	return {
		kind: 'new-invite',
		slug: invite.person.slug,
		tag: invite.person.tag,
		link: inviteLinkFor(origin, invite.linkPath),
		code: invite.code
	};
}

export function revealNewCode(person: InviteSummary, newCode: NewCode, origin: string): CodeReveal {
	return {
		kind: 'new-code',
		slug: person.slug,
		tag: person.tag,
		link: inviteLinkFor(origin, person.linkPath),
		code: newCode.code
	};
}

export function revealNewLink(person: InviteSummary, newLink: NewLink, origin: string): CodeReveal {
	return {
		kind: 'new-link',
		slug: person.slug,
		tag: person.tag,
		link: inviteLinkFor(origin, newLink.linkPath),
		code: null
	};
}

/** The message to paste: with the code when there is one, otherwise just the new link. */
export function revealMessage(reveal: CodeReveal): string {
	return reveal.code === null
		? `Hey ${reveal.tag}! Here's your new TheChristmasZone link 🎄\nLink: ${reveal.link}\nYour code is the same as before.`
		: inviteMessageFor(reveal.tag, reveal.link, reveal.code);
}
