import type { FetchFunction } from './apiClient.ts';

/** A canned answer with a status other than 200, e.g. `fakeAnswer(401)`. */
export class FakeAnswer {
	readonly status: number;
	readonly body: unknown;
	readonly headers: Readonly<Record<string, string>>;

	constructor(status: number, body: unknown = null, headers: Record<string, string> = {}) {
		this.status = status;
		this.body = body;
		this.headers = headers;
	}
}

/** e.g. `fakeAnswer(401)`, or `fakeAnswer(429, null, { 'Retry-After': '600' })`. */
export function fakeAnswer(
	status: number,
	body: unknown = null,
	headers: Record<string, string> = {}
): FakeAnswer {
	return new FakeAnswer(status, body, headers);
}

/** One request the fake received. */
export interface FakeRequest {
	readonly url: string;
	readonly method: string;
	readonly headers: Readonly<Record<string, string>>;
	/** Parsed JSON, the `FormData` itself for a multipart form, or null with no body. */
	readonly body: unknown;
}

function bodyOf(init: RequestInit | undefined): unknown {
	if (typeof init?.body === 'string') {
		return JSON.parse(init.body);
	}
	return init?.body ?? null;
}

/**
 * A stand-in for `fetch` in tests: answers each path with canned JSON (200), or with a `fakeAnswer(...)`
 * for another status; anything else is a 404. Keys are paths ("/api/songs") or a method and a path
 * ("POST /api/songs"). It remembers every request it got.
 */
export function fakeFetch(
	routes: Record<string, unknown>
): FetchFunction & { requestedUrls: string[]; requests: FakeRequest[] } {
	const requestedUrls: string[] = [];
	const requests: FakeRequest[] = [];
	const fetchFunction = async (input: string, init?: RequestInit) => {
		requestedUrls.push(input);
		requests.push({
			url: input,
			method: init?.method ?? 'GET',
			headers: (init?.headers as Record<string, string> | undefined) ?? {},
			body: bodyOf(init)
		});
		// A relative address ("/api/party", the same-origin site) is read against a made-up origin, as a page would.
		const path = new URL(input, 'http://same-origin.test').pathname;
		// A route can be keyed by method too ("PUT /api/songs/1/vote"); that wins over the plain path.
		const key = [`${init?.method ?? 'GET'} ${path}`, path].find((candidate) => candidate in routes);
		if (key === undefined) {
			return new Response('Not found', { status: 404, statusText: 'Not Found' });
		}
		const answer = routes[key];
		const { status, body, headers } =
			answer instanceof FakeAnswer ? answer : { status: 200, body: answer, headers: {} };
		return new Response(body === null ? null : JSON.stringify(body), {
			status,
			headers: { 'Content-Type': 'application/json', ...headers }
		});
	};
	return Object.assign(fetchFunction, { requestedUrls, requests });
}
