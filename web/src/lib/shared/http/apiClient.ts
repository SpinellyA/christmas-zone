import { ApiProblem } from './apiProblem.ts';
import type { SessionTokenStore } from './sessionTokenStore.ts';

/** The `fetch` function shape, so tests can hand in a fake one. */
export type FetchFunction = (input: string, init?: RequestInit) => Promise<Response>;

/**
 * Talks JSON to the TheChristmasZone API (the .NET project in `api/`).
 * Every HTTP service goes through this, so the base address, the session token and error handling live in one place.
 *
 * With a `sessions` store, every request carries `Authorization: Bearer <token>` once someone has signed in,
 * and a 401 answer to a read tells the store the session is no longer accepted (see `SessionTokenStore.reject`).
 */
export class ApiClient {
	readonly #baseUrl: string;
	readonly #fetch: FetchFunction;
	readonly #sessions: SessionTokenStore | null;

	constructor(
		baseUrl: string,
		fetchFunction: FetchFunction = (input, init) => fetch(input, init),
		sessions: SessionTokenStore | null = null
	) {
		// "http://localhost:5300/" and "http://localhost:5300" mean the same thing.
		this.#baseUrl = baseUrl.replace(/\/+$/, '');
		this.#fetch = fetchFunction;
		this.#sessions = sessions;
	}

	/** GETs `path` (e.g. "/api/party") and returns the parsed JSON. Any non-2xx answer throws. */
	async getJson<T>(path: string): Promise<T> {
		const response = await this.#get(path);
		if (!response.ok) {
			throw await ApiProblem.from('GET', path, response);
		}
		return (await response.json()) as T;
	}

	/** Like `getJson`, but a 404 means "there's no such thing" and gives `null`. Other refusals throw an `ApiProblem`. */
	async getJsonOrNull<T>(path: string): Promise<T | null> {
		const response = await this.#get(path);
		if (response.status === 404) {
			return null;
		}
		if (!response.ok) {
			throw await ApiProblem.from('GET', path, response);
		}
		return (await response.json()) as T;
	}

	/**
	 * POSTs `body` as JSON and returns the raw response, so the caller can tell the answers apart
	 * (signing in reads 200, 401 and 429 differently). A 401 here is not treated as a lost session.
	 */
	postJson(path: string, body: unknown): Promise<Response> {
		return this.#fetch(`${this.#baseUrl}${path}`, {
			method: 'POST',
			headers: { ...this.#headers(), 'Content-Type': 'application/json' },
			body: JSON.stringify(body)
		});
	}

	/**
	 * A write (POST, PUT or DELETE), with `body` as JSON when there is one. Returns the parsed answer, or
	 * `undefined` for 204 No Content. Any other non-2xx answer throws an `ApiProblem` carrying the API's message,
	 * and a 401 also tells the session store the session is gone, as for reads.
	 */
	async sendJson<T>(method: 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<T> {
		const response = await this.#fetch(`${this.#baseUrl}${path}`, {
			method,
			headers:
				body === undefined
					? this.#headers()
					: { ...this.#headers(), 'Content-Type': 'application/json' },
			body: body === undefined ? undefined : JSON.stringify(body)
		});
		return this.#readWriteAnswer<T>(method, path, response);
	}

	/**
	 * A write with a multipart form (e.g. an invite with a photo file). The browser sets the multipart
	 * `Content-Type` and its boundary itself. Answers like `sendJson`.
	 */
	async sendForm<T>(method: 'POST' | 'PUT', path: string, form: FormData): Promise<T> {
		const response = await this.#fetch(`${this.#baseUrl}${path}`, {
			method,
			headers: this.#headers(),
			body: form
		});
		return this.#readWriteAnswer<T>(method, path, response);
	}

	/** The full address of a path on the API, e.g. a photo's "/api/participants/mika/photo?v=1". */
	urlFor(path: string): string {
		return /^https?:\/\//.test(path) ? path : `${this.#baseUrl}${path}`;
	}

	async #readWriteAnswer<T>(method: string, path: string, response: Response): Promise<T> {
		if (response.status === 401) {
			this.#sessions?.reject();
		}
		if (!response.ok) {
			throw await ApiProblem.from(method, path, response);
		}
		if (response.status === 204) {
			return undefined as T;
		}
		return (await response.json()) as T;
	}

	async #get(path: string): Promise<Response> {
		const response = await this.#fetch(`${this.#baseUrl}${path}`, { headers: this.#headers() });
		if (response.status === 401) {
			this.#sessions?.reject();
		}
		return response;
	}

	#headers(): Record<string, string> {
		const accessToken = this.#sessions?.accessToken;
		return accessToken
			? { Accept: 'application/json', Authorization: `Bearer ${accessToken}` }
			: { Accept: 'application/json' };
	}
}
