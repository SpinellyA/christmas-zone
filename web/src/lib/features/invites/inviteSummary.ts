import type { ParticipantStatus } from '#lib/features/participants/participant.ts';

/** One invite as the Host sees it on Admin. Never the code: only its hash is kept on the server. */
export interface InviteSummary {
	readonly slug: string;
	readonly tag: string;
	readonly fullName: string;
	readonly photoUrl: string | null;
	readonly status: ParticipantStatus;
	/** When the Host made the invite (ms since 1970, UTC). */
	readonly invitedAt: number;
	readonly joinedAt: number | null;
	readonly isHost: boolean;
	/** "/invite/{token}": put the site's address in front to get the link to send. */
	readonly linkPath: string;
	/** Their glow colour, `#rrggbb`. */
	readonly color: string;
}
