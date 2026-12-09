import { EventSource } from '#lib/shared/events/eventSource.ts';
import type { ApiClient } from '#lib/shared/http/apiClient.ts';
import { instantFromIso } from '#lib/shared/http/instantFromIso.ts';
import type { Announcement } from './announcement.ts';
import type { AnnouncementService } from './announcementService.ts';

/** An announcement as the API sends it: the same fields, with the time as ISO text. */
export type AnnouncementDto = Omit<Announcement, 'postedAt'> & { readonly postedAt: string };

function announcementFrom(dto: AnnouncementDto): Announcement {
	return { ...dto, postedAt: instantFromIso(dto.postedAt) };
}

/**
 * The news feed on the API: `GET /api/announcements` (already pinned first, then newest first), and posting
 * (Host only) with `POST /api/admin/announcements`. The server sets the author (the Host, from the session)
 * and the time, so what's raised to listeners is the server's copy, not the draft.
 */
export class HttpAnnouncementService implements AnnouncementService {
	readonly #api: ApiClient;
	readonly #posted = new EventSource<Announcement>();
	/** Posts already raised, so the Host's own post isn't announced twice (once here, once by live updates). */
	readonly #raisedIds = new Set<string>();

	constructor(api: ApiClient) {
		this.#api = api;
	}

	async getFeed(): Promise<readonly Announcement[]> {
		const dtos = await this.#api.getJson<AnnouncementDto[]>('/api/announcements');
		return dtos.map(announcementFrom);
	}

	/** Sends the tag, title, message and pin. Throws an `ApiProblem` if the API refuses it. */
	async post(announcement: Announcement): Promise<void> {
		const saved = await this.#api.sendJson<AnnouncementDto>('POST', '/api/admin/announcements', {
			tag: announcement.tag,
			title: announcement.title,
			body: announcement.body,
			isPinned: announcement.isPinned
		});
		this.#raiseOnce(saved);
	}

	/** Live updates: the Host posted news (here or on another device). Toasts, the feed and the TV react. */
	receiveRemotePost(dto: AnnouncementDto): void {
		this.#raiseOnce(dto);
	}

	onPosted(listener: (announcement: Announcement) => void): () => void {
		return this.#posted.listen(listener);
	}

	#raiseOnce(dto: AnnouncementDto): void {
		if (this.#raisedIds.has(dto.id)) {
			return;
		}
		this.#raisedIds.add(dto.id);
		this.#posted.raise(announcementFrom(dto));
	}
}
