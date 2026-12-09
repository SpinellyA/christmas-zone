import {
	participantFromDto,
	type ParticipantDto
} from '#lib/features/participants/httpParticipantService.ts';
import type { ParticipantStatus } from '#lib/features/participants/participant.ts';
import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import { instantFromIso } from '#lib/shared/http/instantFromIso.ts';
import type { Invitation } from './invitation.ts';
import type { JoinService } from './joinService.ts';
import type { SignInResult } from './signInResult.ts';

/** The answer to a right code, from `POST /api/invites/{token}/join` and `POST /api/session` alike. */
export interface SessionDto {
	readonly accessToken: string;
	readonly expiresAt: string;
	readonly viewer: ParticipantDto;
	readonly isHost: boolean;
}

/** `GET /api/invites/{token}`. */
interface InvitationDto {
	readonly tag: string;
	readonly photoUrl: string | null;
	readonly status: ParticipantStatus;
}

/** Reads `Retry-After` (whole seconds), or null when it's missing or not a number. */
function retryAfterOf(response: Response): number | null {
	const header = response.headers.get('Retry-After');
	const seconds = header === null ? Number.NaN : Number(header);
	return Number.isFinite(seconds) ? seconds : null;
}

/**
 * Real joining and sign-in against the API:
 * - `GET /api/invites/{token}` greets the link's owner on the invite page;
 * - `POST /api/invites/{token}/join` with `{ code }` makes them officially in and signs them in;
 * - `POST /api/session` with `{ tag, code }` signs them back in later.
 * Wrong codes (401), lockouts (429 + Retry-After) and unknown links (404) come back as outcomes, not errors.
 */
export class HttpJoinService implements JoinService {
	readonly #api: ApiClient;

	constructor(api: ApiClient) {
		this.#api = api;
	}

	async getInvitation(token: string): Promise<Invitation | null> {
		const dto = await this.#api.getJsonOrNull<InvitationDto>(
			`/api/invites/${encodeURIComponent(token)}`
		);
		return dto
			? {
					tag: dto.tag,
					photoUrl: dto.photoUrl ? this.#api.urlFor(dto.photoUrl) : null,
					status: dto.status
				}
			: null;
	}

	joinWithCode(token: string, code: string): Promise<SignInResult> {
		return this.#send(`/api/invites/${encodeURIComponent(token)}/join`, { code });
	}

	signIn(tag: string, code: string): Promise<SignInResult> {
		return this.#send('/api/session', { tag: tag.trim(), code });
	}

	async #send(path: string, body: object): Promise<SignInResult> {
		const response = await this.#api.postJson(path, body);
		if (response.status === 401) {
			return { outcome: 'wrong-code' };
		}
		if (response.status === 429) {
			return { outcome: 'locked-out', retryAfterSeconds: retryAfterOf(response) };
		}
		if (response.status === 404) {
			return { outcome: 'unknown-invite' };
		}
		if (!response.ok) {
			throw new Error(`POST ${path} failed with ${response.status} ${response.statusText}`);
		}
		const dto = (await response.json()) as SessionDto;
		return {
			outcome: 'signed-in',
			viewer: participantFromDto(dto.viewer, this.#api),
			isHost: dto.isHost,
			session: { accessToken: dto.accessToken, expiresAt: instantFromIso(dto.expiresAt) }
		};
	}
}
