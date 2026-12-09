import type { Participant } from './participant.ts';

/** The guest list: everyone invited, in invite order, joined or not. Joining is sign-in's job (see `JoinService`). */
export interface ParticipantService {
	getAll(): Promise<readonly Participant[]>;
	getBySlug(slug: string): Promise<Participant | null>;
	/**
	 * Called when the guest list changes: someone is invited, edited, taken back, or joins.
	 * With the API that's the live `GuestsChanged` message. Returns a function that stops listening.
	 */
	onChanged(listener: () => void): () => void;
}
