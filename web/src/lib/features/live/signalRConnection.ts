import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import type { LiveConnection, LiveConnectionOptions } from './liveConnection.ts';
import { PARTY_HUB_PATH } from './partyHubEvents.ts';
import { SessionAwareHttpClient } from './sessionAwareHttpClient.ts';

/**
 * A real SignalR connection to the API's hub (`services.ts` loads this file only in API mode, and only once
 * there's a session, so the mock-data site never downloads the SignalR library).
 *
 * The session token goes in `accessTokenFactory`: SignalR sends it as `Authorization: Bearer ...` while setting
 * up, and as `?access_token=...` on the WebSocket (browsers can't add headers to one). No cookies are involved,
 * so `withCredentials` is off.
 */
export function createSignalRConnection(
	apiBaseUrl: string,
	options: LiveConnectionOptions
): LiveConnection {
	return new HubConnectionBuilder()
		.withUrl(`${apiBaseUrl.replace(/\/+$/, '')}${PARTY_HUB_PATH}`, {
			accessTokenFactory: () => options.accessToken(),
			withCredentials: false,
			httpClient: new SessionAwareHttpClient(() => options.onUnauthorized())
		})
		.withAutomaticReconnect({
			nextRetryDelayInMilliseconds: (retry) => options.retryDelay(retry.previousRetryCount)
		})
		.configureLogging(LogLevel.Warning)
		.build();
}
