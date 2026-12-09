import { ApiProblem } from '#lib/shared/http/apiProblem.ts';
import type { Invitation } from './invitation.ts';
import type { JoinService } from './joinService.ts';

/** What the invite page found behind its link. */
export type InvitationLookup =
	| { readonly kind: 'found'; readonly invitation: Invitation }
	/** Nobody has this link: mistyped, cut short, or the Host made a new one. */
	| { readonly kind: 'unknown' }
	/** The link couldn't be checked right now (too many lookups, or no connection). */
	| { readonly kind: 'problem'; readonly message: string };

/** Looks up an invite link, turning every way it can go into something the page can say. */
export async function lookUpInvitation(join: JoinService, token: string): Promise<InvitationLookup> {
	try {
		const invitation = await join.getInvitation(token);
		return invitation ? { kind: 'found', invitation } : { kind: 'unknown' };
	} catch (error) {
		if (error instanceof ApiProblem && error.status === 429) {
			return {
				kind: 'problem',
				message: 'Too many tries from this device. Wait a minute, then open the link again.'
			};
		}
		return {
			kind: 'problem',
			message: "Couldn't reach the party server. Check your connection and open the link again."
		};
	}
}
