import type { Participant } from '#lib/features/participants/participant.ts';
import type { InviteForm } from './inviteForm.ts';
import type { InviteSummary } from './inviteSummary.ts';

/** A new invite. `code` is shown to the Host once, here, and can never be read again. */
export interface NewInvite {
	readonly person: Participant;
	readonly linkPath: string;
	readonly code: string;
}

/** A friend's new code, shown once. Their old code (and their sessions) stopped working. */
export interface NewCode {
	readonly slug: string;
	readonly code: string;
}

/** A friend's new personal link. Their old one stopped working. */
export interface NewLink {
	readonly slug: string;
	readonly linkPath: string;
}

/**
 * The Host's invite tools. Refusals throw an `ApiProblem` with the server's words (or the demo's same words):
 * a badly shaped tag or photo (400, by field), a tag that's taken (409), deleting someone who joined (409).
 */
export interface AdminInviteService {
	/** Everyone on the guest list, in invite order, with status and link. */
	list(): Promise<readonly InviteSummary[]>;
	create(form: InviteForm): Promise<NewInvite>;
	/** Changes their tag, full name and/or photo (a null photo keeps the current one). */
	edit(slug: string, form: InviteForm): Promise<InviteSummary>;
	resetCode(slug: string): Promise<NewCode>;
	reissueLink(slug: string): Promise<NewLink>;
	/** Takes back an invite nobody has used yet. */
	remove(slug: string): Promise<void>;
}
