import type { ParticipantDto } from './httpParticipantService.ts';
import type { Participant } from './participant.ts';

/** A person as the API would send them (times as UTC text). For tests that play the API with the demo people. */
export function participantDtoOf(person: Participant): ParticipantDto {
	return {
		...person,
		joinedAt: person.joinedAt === null ? null : new Date(person.joinedAt).toISOString()
	};
}
