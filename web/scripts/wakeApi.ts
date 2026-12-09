/**
 * Before a build prerenders the public pages from an API somewhere else (`VITE_API_URL` is a full address; the
 * hosted same-origin build skips this, see apiUrlMode.ts), make sure the API is awake.
 *
 * A free host's API may sleep after idle minutes and take about a minute to wake up, or still be deploying. So this asks `GET /health` until it answers, waiting longer each time
 * (2, 4, 8, 16, then every 30 seconds), for up to two minutes. Asking also wakes it up.
 *
 * Only a 200 with the exact text "Healthy" counts: a host's "waking up" page doesn't.
 * Plain TypeScript with no imports, so `vite.config.ts` can use it and the tests can hand in a fake clock and fetch.
 */

/** What the API's `GET /health` answers when it's up. */
export const HEALTHY = 'Healthy';

/** How long the build keeps trying before it gives up and prerenders the neutral shell. */
export const DEFAULT_WAKE_BUDGET_MS = 120_000;

/** How long one try may take: a sleeping instance holds the request while it wakes. */
export const DEFAULT_TRY_TIMEOUT_MS = 30_000;

export interface WakeApiOptions {
	/** The API's address, e.g. "https://tcz-api.onrender.com". */
	readonly apiUrl: string;
	readonly fetch?: (url: string, init: { signal: AbortSignal }) => Promise<Response>;
	readonly sleep?: (ms: number) => Promise<void>;
	readonly now?: () => number;
	readonly log?: (line: string) => void;
	readonly budgetMs?: number;
	readonly tryTimeoutMs?: number;
}

export interface WakeApiResult {
	readonly isAwake: boolean;
	readonly tries: number;
	readonly elapsedMs: number;
}

/** The wait before try number `nextTry` (2, 3, ...): 2, 4, 8, 16 seconds, then 30 seconds each time. */
export function waitBeforeTry(nextTry: number): number {
	return Math.min(2 ** (nextTry - 1), 30) * 1000;
}

/** Asks the API's `/health` until it answers "Healthy" or the time budget runs out. */
export async function wakeApi(options: WakeApiOptions): Promise<WakeApiResult> {
	const {
		fetch: fetchFunction = (url, init) => fetch(url, init),
		sleep = (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
		now = () => Date.now(),
		log = (line) => console.log(line),
		budgetMs = DEFAULT_WAKE_BUDGET_MS,
		tryTimeoutMs = DEFAULT_TRY_TIMEOUT_MS
	} = options;
	const healthUrl = `${options.apiUrl.trim().replace(/\/+$/, '')}/health`;
	const startedAt = now();
	const elapsed = () => now() - startedAt;

	for (let attempt = 1; ; attempt++) {
		const remainingMs = budgetMs - elapsed();
		const problem = await askHealth(fetchFunction, healthUrl, Math.min(tryTimeoutMs, remainingMs));
		if (problem === null) {
			log(`[wake-api] ${healthUrl} is up (try ${attempt}, after ${seconds(elapsed())}).`);
			return { isAwake: true, tries: attempt, elapsedMs: elapsed() };
		}

		const wait = waitBeforeTry(attempt + 1);
		if (elapsed() + wait >= budgetMs) {
			log(
				`[wake-api] ${healthUrl}: try ${attempt} failed (${problem}). Giving up after ${seconds(elapsed())}.`
			);
			return { isAwake: false, tries: attempt, elapsedMs: elapsed() };
		}
		log(
			`[wake-api] ${healthUrl}: try ${attempt} failed (${problem}). Trying again in ${seconds(wait)}.`
		);
		await sleep(wait);
	}
}

/** Null when the API answered "Healthy"; otherwise a short reason for the log. */
async function askHealth(
	fetchFunction: NonNullable<WakeApiOptions['fetch']>,
	url: string,
	timeoutMs: number
): Promise<string | null> {
	try {
		const response = await fetchFunction(url, {
			signal: AbortSignal.timeout(Math.max(timeoutMs, 1))
		});
		if (!response.ok) {
			return `HTTP ${response.status}`;
		}
		const body = (await response.text()).trim();
		return body === HEALTHY ? null : 'answered, but not with "Healthy"';
	} catch (error) {
		return describe(error);
	}
}

function describe(error: unknown): string {
	if (error instanceof Error) {
		if (error.name === 'TimeoutError' || error.name === 'AbortError') {
			return 'no answer in time';
		}
		const cause = (error as Error & { cause?: { code?: string } }).cause;
		return cause?.code ?? error.message;
	}
	return String(error);
}

function seconds(ms: number): string {
	return `${Math.round(ms / 1000)}s`;
}
