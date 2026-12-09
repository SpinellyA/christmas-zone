import {
	participantFromDto,
	type ParticipantDto
} from '#lib/features/participants/httpParticipantService.ts';
import type { ParticipantStatus } from '#lib/features/participants/participant.ts';
import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import { instantFromIso } from '#lib/shared/http/instantFromIso.ts';
import type { AdminInviteService, NewCode, NewInvite, NewLink } from './adminInviteService.ts';
import { inviteFormData, type InviteForm } from './inviteForm.ts';
import type { InviteSummary } from './inviteSummary.ts';

/** `GET /api/admin/invites`, one row. */
export interface InviteSummaryDto {
	readonly slug: string;
	readonly tag: string;
	readonly fullName: string;
	readonly photoUrl: string | null;
	readonly status: ParticipantStatus;
	readonly invitedAt: string;
	readonly joinedAt: string | null;
	readonly isHost: boolean;
	readonly linkPath: string;
	readonly color: string;
}

/** `POST /api/admin/invites` (201). */
interface NewInviteDto {
	readonly participant: ParticipantDto;
	readonly linkPath: string;
	readonly code: string;
}

/**
 * The Host's invite tools on the API (`/api/admin/invites...`). Creating and editing send a multipart form,
 * because of the photo. Answers with a code are shown once by the page and never stored or logged here.
 */
export class HttpAdminInviteService implements AdminInviteService {
	readonly #api: ApiClient;

	constructor(api: ApiClient) {
		this.#api = api;
	}

	async list(): Promise<readonly InviteSummary[]> {
		const dtos = await this.#api.getJson<InviteSummaryDto[]>('/api/admin/invites');
		return dtos.map((dto) => this.#summaryFrom(dto));
	}

	async create(form: InviteForm): Promise<NewInvite> {
		const dto = await this.#api.sendForm<NewInviteDto>(
			'POST',
			'/api/admin/invites',
			inviteFormData(form)
		);
		return {
			person: participantFromDto(dto.participant, this.#api),
			linkPath: dto.linkPath,
			code: dto.code
		};
	}

	async edit(slug: string, form: InviteForm): Promise<InviteSummary> {
		const dto = await this.#api.sendForm<InviteSummaryDto>(
			'PUT',
			`/api/admin/invites/${encodeURIComponent(slug)}`,
			inviteFormData(form)
		);
		return this.#summaryFrom(dto);
	}

	resetCode(slug: string): Promise<NewCode> {
		return this.#api.sendJson<NewCode>('POST', `/api/admin/invites/${encodeURIComponent(slug)}/code`);
	}

	reissueLink(slug: string): Promise<NewLink> {
		return this.#api.sendJson<NewLink>('POST', `/api/admin/invites/${encodeURIComponent(slug)}/link`);
	}

	async remove(slug: string): Promise<void> {
		await this.#api.sendJson<void>('DELETE', `/api/admin/invites/${encodeURIComponent(slug)}`);
	}

	#summaryFrom(dto: InviteSummaryDto): InviteSummary {
		return {
			...dto,
			photoUrl: dto.photoUrl ? this.#api.urlFor(dto.photoUrl) : null,
			invitedAt: instantFromIso(dto.invitedAt),
			joinedAt: dto.joinedAt ? instantFromIso(dto.joinedAt) : null,
			color: dto.color.toLowerCase()
		};
	}
}
