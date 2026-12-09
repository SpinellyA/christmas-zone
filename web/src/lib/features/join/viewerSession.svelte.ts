import type { Participant } from '#lib/features/participants/participant.ts';
import { DEMO_HOST_SLUG } from '#lib/features/participants/participantSeed.ts';
import type { ParticipantService } from '#lib/features/participants/participantService.ts';
import type { BrowserStorage } from '#lib/shared/browser/browserStorage.ts';
import type { SessionTokenStore, StoredSession } from '#lib/shared/http/sessionTokenStore.ts';
import type { JoinService } from './joinService.ts';
import type { SignInResult } from './signInResult.ts';

const STORAGE_KEY = 'tcz.viewer';

/**
 * Who is using the app right now, remembered in localStorage.
 * `viewer`, `isHost` and `isLoaded` are reactive, so components update when someone signs in or out.
 *
 * On the mock data (`sessions` is null) any six digits work and the demo picker can sign anyone in; the demo's
 * Host is Andi. With the API, you're only signed in while there's a valid session token: if it's missing, expired
 * or the API refuses it (401), the viewer is forgotten. Whether you're the Host comes from the API's sign-in answer.
 */
export class ViewerSession {
	viewer: Participant | null = $state(null);
	/** True when the viewer is the Host, so Admin shows. The API still checks every Host request itself. */
	isHost = $state(false);
	/** False until the saved sign-in has been read, so private pages never flash before the redirect. */
	isLoaded = $state(false);
	/**
	 * True when this browser is the TV (a Party Mode display session from the API): nobody is signed in,
	 * and the demo menu and personal pages stay out of reach.
	 */
	isPartyScreen = $state(false);

	readonly #storage: BrowserStorage;
	readonly #participants: ParticipantService;
	readonly #join: JoinService;
	readonly #sessions: SessionTokenStore | null;
	#loading: Promise<void> | null = null;

	constructor(
		storage: BrowserStorage,
		participants: ParticipantService,
		join: JoinService,
		sessions: SessionTokenStore | null = null
	) {
		this.#storage = storage;
		this.#participants = participants;
		this.#join = join;
		this.#sessions = sessions;
		sessions?.onRejected(() => {
			this.isPartyScreen = false;
			this.#forget();
		});
		// The Host may change your tag or photo while you're here: keep the top bar and your pages current.
		participants.onChanged(() => void this.#refreshViewer());
	}

	/** Restores the last viewer from storage. Safe to call more than once. */
	load(): Promise<void> {
		this.#loading ??= this.#restore();
		return this.#loading;
	}

	/** The invite page: joins with the personal link + code. On success the viewer (and the API session) is kept. */
	async join(token: string, code: string): Promise<SignInResult> {
		return this.#keep(await this.#join.joinWithCode(token, code));
	}

	/** The sign-in page: tag + code, for coming back later. */
	async signIn(tag: string, code: string): Promise<SignInResult> {
		return this.#keep(await this.#join.signIn(tag, code));
	}

	/** Mock data only (the demo picker): become someone without a code. The API never accepts this. */
	async becomeForDemo(participant: Participant): Promise<void> {
		this.#remember(participant, participant.slug === DEMO_HOST_SLUG);
	}

	async signOut(): Promise<void> {
		this.#sessions?.clear();
		this.isPartyScreen = false;
		this.#forget();
	}

	/**
	 * The Host's "Open Party Mode on this screen": this browser stops being the Host and becomes the TV.
	 * The Host's own session is forgotten here (it still works on their other devices), and the display
	 * session from `POST /api/admin/display-session` takes its place.
	 */
	handOverToPartyScreen(session: StoredSession): void {
		this.#forget();
		this.#sessions?.save({ ...session, kind: 'display' });
		this.isPartyScreen = this.#sessions !== null;
	}

	#keep(result: SignInResult): SignInResult {
		if (result.outcome === 'signed-in') {
			if (result.session) {
				this.#sessions?.save({ ...result.session, kind: 'friend', isHost: result.isHost });
			}
			this.isPartyScreen = false;
			this.#remember(result.viewer, result.isHost);
		}
		return result;
	}

	#remember(participant: Participant, isHost: boolean): void {
		this.viewer = participant;
		this.isHost = isHost;
		this.isLoaded = true;
		this.#storage.set(STORAGE_KEY, participant.slug);
	}

	#forget(): void {
		this.viewer = null;
		this.isHost = false;
		this.#storage.remove(STORAGE_KEY);
	}

	async #refreshViewer(): Promise<void> {
		const slug = this.viewer?.slug;
		if (!slug) {
			return;
		}
		const fresh = await this.#participants.getBySlug(slug);
		if (fresh && this.viewer?.slug === slug) {
			this.viewer = fresh;
		}
	}

	async #restore(): Promise<void> {
		const savedSlug = this.#storage.get(STORAGE_KEY);
		const hasSession = this.#sessions === null || this.#sessions.accessToken !== null;
		this.isPartyScreen = this.#sessions?.isDisplay ?? false;
		if (this.isPartyScreen) {
			this.#forget(); // the TV is nobody
		} else if (savedSlug && hasSession) {
			this.viewer = await this.#participants.getBySlug(savedSlug);
			this.isHost =
				this.viewer !== null &&
				(this.#sessions ? this.#sessions.isHost : this.viewer.slug === DEMO_HOST_SLUG);
		} else if (savedSlug) {
			this.#forget(); // The session expired: sign in again with your tag and code.
		}
		this.isLoaded = true;
	}
}
