import {
	publicLocationFromDto,
	type PublicLocationDto
} from '#lib/features/participants/httpParticipantService.ts';
import type { ParticipantStatus } from '#lib/features/participants/participant.ts';
import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import type { AdminLocationRow } from './adminLocationRow.ts';
import type { AdminLocationService } from './adminLocationService.ts';
import { locationChangeBody, type LocationChange } from './locationChange.ts';

/** `GET /api/admin/locations`, one row (and the answer to a PUT). */
export interface AdminLocationRowDto {
	readonly slug: string;
	readonly tag: string;
	readonly fullName: string;
	readonly photoUrl: string | null;
	readonly color: string;
	readonly status: ParticipantStatus;
	readonly livesAtHouse: boolean;
	readonly exactLat: number | null;
	readonly exactLng: number | null;
	readonly location: PublicLocationDto | null;
}

/**
 * The Host's location tools on the API: `GET /api/admin/locations` and
 * `PUT /api/admin/participants/{slug}/location`. After a save, `onSaved` lets this browser's guest list read again
 * straight away (other browsers hear the live `GuestsChanged`).
 */
export class HttpAdminLocationService implements AdminLocationService {
	readonly #api: ApiClient;
	readonly #onSaved: () => void;

	constructor(api: ApiClient, onSaved: () => void = () => {}) {
		this.#api = api;
		this.#onSaved = onSaved;
	}

	async list(): Promise<readonly AdminLocationRow[]> {
		const dtos = await this.#api.getJson<AdminLocationRowDto[]>('/api/admin/locations');
		return dtos.map((dto) => this.#rowFrom(dto));
	}

	async set(slug: string, change: LocationChange): Promise<AdminLocationRow> {
		const dto = await this.#api.sendJson<AdminLocationRowDto>(
			'PUT',
			`/api/admin/participants/${encodeURIComponent(slug)}/location`,
			locationChangeBody(change)
		);
		this.#onSaved();
		return this.#rowFrom(dto);
	}

	#rowFrom(dto: AdminLocationRowDto): AdminLocationRow {
		return {
			slug: dto.slug,
			tag: dto.tag,
			fullName: dto.fullName,
			photoUrl: dto.photoUrl ? this.#api.urlFor(dto.photoUrl) : null,
			color: dto.color.toLowerCase(),
			status: dto.status,
			livesAtHouse: dto.livesAtHouse,
			exactLat: dto.exactLat,
			exactLng: dto.exactLng,
			location: dto.livesAtHouse ? null : publicLocationFromDto(dto.location)
		};
	}
}
