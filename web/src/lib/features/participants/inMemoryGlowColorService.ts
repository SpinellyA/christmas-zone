import { ApiProblem } from '#lib/shared/http/apiProblem.ts';
import { isGlowHex, normalizeGlowColor, type NormalizedGlowColor } from './glowColor.ts';
import type { GlowColorService } from './glowColorService.ts';
import type { InMemoryParticipantService } from './inMemoryParticipantService.ts';

const WRONG_SHAPE = 'A colour is # and six hex digits, like #4c9bff.';

/** The mock data's colour changes: the same rules as the API, kept in this browser's memory until a reload. */
export class InMemoryGlowColorService implements GlowColorService {
	readonly #participants: InMemoryParticipantService;

	constructor(participants: InMemoryParticipantService) {
		this.#participants = participants;
	}

	async setMyColor(participantSlug: string, color: string): Promise<NormalizedGlowColor> {
		if (!isGlowHex(color)) {
			throw new ApiProblem(400, [WRONG_SHAPE], 'Demo refused (400)', { color: [WRONG_SHAPE] });
		}
		const person = await this.#participants.getBySlug(participantSlug);
		if (!person) {
			throw new ApiProblem(404, [], 'Demo refused (404)');
		}
		const normalized = normalizeGlowColor(color);
		this.#participants.update({ ...person, color: normalized.color });
		return normalized;
	}
}
