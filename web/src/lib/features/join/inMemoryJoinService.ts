import type { InMemoryParticipantService } from '#lib/features/participants/inMemoryParticipantService.ts';
import type { Participant } from '#lib/features/participants/participant.ts';
import { DEMO_HOST_SLUG } from '#lib/features/participants/participantSeed.ts';
import { isCodeComplete } from './codeDigits.ts';
import type { Invitation } from './invitation.ts';
import type { JoinService } from './joinService.ts';
import type { SignInResult } from './signInResult.ts';

/**
 * The mock data's sign-in. Demo invite links come from the seed (`/invite/demo-kai`), and any six digits work,
 * for the link and for a demo tag alike. Joining marks an invited demo guest as officially in.
 */
export class InMemoryJoinService implements JoinService {
	readonly #participants: InMemoryParticipantService;
	readonly #now: () => number;

	constructor(participants: InMemoryParticipantService, now: () => number = () => Date.now()) {
		this.#participants = participants;
		this.#now = now;
	}

	async getInvitation(token: string): Promise<Invitation | null> {
		const person = this.#participants.findByToken(token);
		return person ? { tag: person.tag, photoUrl: person.photoUrl, status: person.status } : null;
	}

	async joinWithCode(token: string, code: string): Promise<SignInResult> {
		const person = this.#participants.findByToken(token);
		if (!person) {
			return { outcome: 'unknown-invite' };
		}
		return this.#signInAs(person, code);
	}

	async signIn(tag: string, code: string): Promise<SignInResult> {
		const person = this.#participants.findByTag(tag);
		return person ? this.#signInAs(person, code) : { outcome: 'wrong-code' };
	}

	#signInAs(person: Participant, code: string): SignInResult {
		if (!isCodeComplete(code)) {
			return { outcome: 'wrong-code' };
		}
		const viewer: Participant =
			person.status === 'Joined' ? person : { ...person, status: 'Joined', joinedAt: this.#now() };
		if (viewer !== person) {
			this.#participants.update(viewer);
		}
		return { outcome: 'signed-in', viewer, isHost: viewer.slug === DEMO_HOST_SLUG, session: null };
	}
}
