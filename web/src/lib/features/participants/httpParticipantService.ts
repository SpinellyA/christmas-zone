import type { PublicLocation } from '#lib/features/locations/publicLocation.ts';
import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import { EventSource } from '#lib/shared/events/eventSource.ts';
import { instantFromIso } from '#lib/shared/http/instantFromIso.ts';
import type { Participant, ParticipantStatus } from './participant.ts';
import type { ParticipantService } from './participantService.ts';

/** A person as the API sends it, everywhere (guest list, leaderboard, a session's viewer). */
export interface ParticipantDto {
	readonly slug: string;
	readonly tag: string;
	readonly fullName: string;
	/** A path on the API ("/api/participants/mika/photo?v=..."), or null. */
	readonly photoUrl: string | null;
	readonly status: ParticipantStatus;
	readonly joinedAt: string | null;
	/** `#rrggbb`, already brightened by the API so it glows on black. */
	readonly color: string;
	/** Lives at the TCZ House (then `location` is null). Older API builds leave it out: false. */
	readonly livesAtHouse?: boolean;
	/** Already blurred by the API (about 250–450 m), with its neighbourhood; null when not placed. */
	readonly location?: PublicLocationDto | null;
}

/** `location` on the public person: blurred, never the exact pin. */
export interface PublicLocationDto {
	readonly lat: number;
	readonly lng: number;
	readonly area: string;
}

/** Turns the API's person into the app's: the photo path becomes a full address on the API, and times become instants. */
export function participantFromDto(dto: ParticipantDto, api: Pick<ApiClient, 'urlFor'>): Participant {
	const livesAtHouse = dto.livesAtHouse === true;
	return {
		slug: dto.slug,
		tag: dto.tag,
		fullName: dto.fullName,
		photoUrl: dto.photoUrl ? api.urlFor(dto.photoUrl) : null,
		status: dto.status,
		joinedAt: dto.joinedAt ? instantFromIso(dto.joinedAt) : null,
		color: dto.color.toLowerCase(),
		livesAtHouse,
		location: livesAtHouse ? null : publicLocationFromDto(dto.location ?? null)
	};
}

/** A usable public location, or null for a missing or broken one. */
export function publicLocationFromDto(dto: PublicLocationDto | null): PublicLocation | null {
	if (!dto || !Number.isFinite(dto.lat) || !Number.isFinite(dto.lng)) {
		return null;
	}
	return { lat: dto.lat, lng: dto.lng, area: dto.area?.trim() || 'Cebu' };
}

/**
 * Reads the guest list from `GET /api/participants` and `GET /api/participants/{slug}`.
 * Invite links and codes are secret: they're checked by the API's sign-in (see `HttpJoinService`).
 */
export class HttpParticipantService implements ParticipantService {
	readonly #api: ApiClient;
	readonly #changed = new EventSource();

	constructor(api: ApiClient) {
		this.#api = api;
	}

	async getAll(): Promise<readonly Participant[]> {
		const dtos = await this.#api.getJson<ParticipantDto[]>('/api/participants');
		return dtos.map((dto) => participantFromDto(dto, this.#api));
	}

	async getBySlug(slug: string): Promise<Participant | null> {
		const dto = await this.#api.getJsonOrNull<ParticipantDto>(
			`/api/participants/${encodeURIComponent(slug)}`
		);
		return dto ? participantFromDto(dto, this.#api) : null;
	}

	onChanged(listener: () => void): () => void {
		return this.#changed.listen(listener);
	}

	/** Live updates: the API said the guest list changed (`GuestsChanged`), so open pages read it again. */
	receiveRemoteChange(): void {
		this.#changed.raise();
	}
}
