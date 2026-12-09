import type { NormalizedGlowColor } from './glowColor.ts';

/**
 * Changing your own glow colour. Refusals throw an `ApiProblem` with the server's words (400 for a bad colour).
 * The guest list (`ParticipantService.onChanged`) hears about the change, so every avatar and the viewer update.
 */
export interface GlowColorService {
	/**
	 * Saves `color` (`#rrggbb`) as `participantSlug`'s colour and answers with what was stored, which may be brighter.
	 * With the API it's always the signed-in friend's own colour; the slug is only used by the mock data.
	 */
	setMyColor(participantSlug: string, color: string): Promise<NormalizedGlowColor>;
}
