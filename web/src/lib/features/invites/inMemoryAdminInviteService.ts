import type { InMemoryParticipantService } from '#lib/features/participants/inMemoryParticipantService.ts';
import { normalizeGlowColor } from '#lib/features/participants/glowColor.ts';
import { defaultGlowColor } from '#lib/features/participants/glowPalette.ts';
import type { Participant } from '#lib/features/participants/participant.ts';
import { DEMO_HOST_SLUG } from '#lib/features/participants/participantSeed.ts';
import { ApiProblem } from '#lib/shared/http/apiProblem.ts';
import { at } from '#lib/shared/time/partyTime.ts';
import type { AdminInviteService, NewCode, NewInvite, NewLink } from './adminInviteService.ts';
import { demoInviteCode } from './demoInviteCode.ts';
import { tidyTag, type InviteForm } from './inviteForm.ts';
import { checkInviteForm, hasInviteFormErrors } from './inviteFormErrors.ts';
import type { InviteSummary } from './inviteSummary.ts';
import { slugFromTag } from './slugFromTag.ts';

/** When the demo's seeded guests were invited. */
const SEED_INVITED_AT = at(2026, 11, 30, 20, 0);
const TAG_TAKEN = 'That tag is already taken. Pick another one.';
const ALREADY_JOINED = "They've already joined, so their invite can't be taken back.";

/** Refuses like the API does, so the Admin page handles both the same way. */
function refusal(status: number, field: string, message: string): ApiProblem {
	return new ApiProblem(status, [message], `Demo refused (${status})`, { [field]: [message] });
}

function newToken(): string {
	return `demo-${Math.random().toString(36).slice(2, 10)}`;
}

/** A picked photo shown straight from this browser's memory (the demo has no server to keep it). */
function localPhotoUrl(photo: File | null): string | null {
	return photo && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(photo) : null;
}

/**
 * The mock data's invite tools: they change the demo guest list in memory (until the page reloads).
 * New invites get a made-up 6-digit code; on the mock data any six digits sign anyone in anyway.
 */
export class InMemoryAdminInviteService implements AdminInviteService {
	readonly #participants: InMemoryParticipantService;
	readonly #invitedAt = new Map<string, number>();
	readonly #now: () => number;

	constructor(participants: InMemoryParticipantService, now: () => number = () => Date.now()) {
		this.#participants = participants;
		this.#now = now;
	}

	async list(): Promise<readonly InviteSummary[]> {
		const everyone = await this.#participants.getAll();
		return everyone.map((person) => this.#summaryOf(person));
	}

	async create(form: InviteForm): Promise<NewInvite> {
		this.#check(form, null);
		const slug = slugFromTag(tidyTag(form.tag), (candidate) =>
			this.#participants.inviteTokenOf(candidate) !== null
		);
		const colorsInUse = (await this.#participants.getAll()).map((someone) => someone.color);
		const person: Participant = {
			slug,
			tag: tidyTag(form.tag),
			fullName: form.fullName.trim(),
			photoUrl: localPhotoUrl(form.photo),
			status: 'Invited',
			joinedAt: null,
			color: form.color ? normalizeGlowColor(form.color).color : defaultGlowColor(slug, colorsInUse),
			livesAtHouse: false,
			location: null
		};
		const token = newToken();
		this.#invitedAt.set(slug, this.#now());
		this.#participants.add(person, token);
		return { person, linkPath: `/invite/${token}`, code: demoInviteCode() };
	}

	async edit(slug: string, form: InviteForm): Promise<InviteSummary> {
		const current = await this.#require(slug);
		this.#check(form, slug);
		const updated: Participant = {
			...current,
			tag: tidyTag(form.tag),
			fullName: form.fullName.trim(),
			photoUrl: form.photo ? localPhotoUrl(form.photo) : current.photoUrl,
			color: form.color ? normalizeGlowColor(form.color).color : current.color
		};
		this.#participants.update(updated);
		return this.#summaryOf(updated);
	}

	async resetCode(slug: string): Promise<NewCode> {
		await this.#require(slug);
		return { slug, code: demoInviteCode() };
	}

	async reissueLink(slug: string): Promise<NewLink> {
		await this.#require(slug);
		const token = newToken();
		this.#participants.setInviteToken(slug, token);
		return { slug, linkPath: `/invite/${token}` };
	}

	async remove(slug: string): Promise<void> {
		const person = await this.#require(slug);
		if (person.status === 'Joined') {
			throw refusal(409, 'generalErrors', ALREADY_JOINED);
		}
		this.#participants.remove(slug);
	}

	#check(form: InviteForm, editingSlug: string | null): void {
		const errors = checkInviteForm(form);
		if (hasInviteFormErrors(errors)) {
			const [field, message] = Object.entries(errors)[0] as [string, string];
			throw refusal(400, field, message);
		}
		if (this.#participants.isTagTaken(tidyTag(form.tag), editingSlug)) {
			throw refusal(409, 'generalErrors', TAG_TAKEN);
		}
	}

	async #require(slug: string): Promise<Participant> {
		const person = await this.#participants.getBySlug(slug);
		if (!person) {
			throw new ApiProblem(404, [], 'Demo refused (404)');
		}
		return person;
	}

	#summaryOf(person: Participant): InviteSummary {
		return {
			...person,
			invitedAt: this.#invitedAt.get(person.slug) ?? SEED_INVITED_AT,
			isHost: person.slug === DEMO_HOST_SLUG,
			linkPath: `/invite/${this.#participants.inviteTokenOf(person.slug) ?? ''}`
		};
	}
}
