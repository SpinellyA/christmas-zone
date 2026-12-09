import { DefaultHttpClient, HttpError, NullLogger, type HttpRequest, type HttpResponse } from '@microsoft/signalr';

/**
 * SignalR's own HTTP client (it uses it to set up and keep up the connection), plus one thing: when the API
 * answers 401, it says so through `onUnauthorized`, so the app can sign this device out. Without it, a refused
 * session would just look like "can't connect" and be retried forever.
 */
export class SessionAwareHttpClient extends DefaultHttpClient {
	readonly #onUnauthorized: () => void;

	constructor(onUnauthorized: () => void) {
		super(NullLogger.instance);
		this.#onUnauthorized = onUnauthorized;
	}

	override async send(request: HttpRequest): Promise<HttpResponse> {
		try {
			return await super.send(request);
		} catch (error) {
			if (error instanceof HttpError && error.statusCode === 401) {
				this.#onUnauthorized();
			}
			throw error;
		}
	}
}
