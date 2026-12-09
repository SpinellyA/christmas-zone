import type { PartyDetails } from '#lib/features/party/partyDetails.ts';
import type { Participant } from './participant.ts';

/** "SkyTally · TheChristmasZone 2026": the title a shared player card shows in a chat preview. */
export function playerCardTitle(person: Participant, party: PartyDetails): string {
	return `${person.tag} · ${party.name}`;
}

/** The preview text under a shared player card. */
export function playerCardDescription(person: Participant, party: PartyDetails): string {
	return person.status === 'Joined'
		? `${person.fullName} is officially in for ${party.name}.`
		: `${person.fullName} is invited to ${party.name}.`;
}
