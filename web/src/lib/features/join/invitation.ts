import type { ParticipantStatus } from '#lib/features/participants/participant.ts';

/** Whose personal invite link this is: just enough to greet them ("Hello, Mika."). */
export interface Invitation {
	readonly tag: string;
	/** Their photo, ready for an <img>, or null. */
	readonly photoUrl: string | null;
	/** Joined means they've used their code before: the page says "welcome back" instead. */
	readonly status: ParticipantStatus;
}
