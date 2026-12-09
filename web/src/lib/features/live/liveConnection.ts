/**
 * The bit of a SignalR `HubConnection` the live updates use. The real one comes from `signalRConnection.ts`;
 * tests hand in a fake, so they never open a socket.
 */
export interface LiveConnection {
	on(event: string, handler: (payload?: unknown) => void): void;
	/** After the connection dropped and came back by itself. */
	onreconnected(callback: () => void): void;
	/** After it closed for good (stopped, or it gave up reconnecting). */
	onclose(callback: () => void): void;
	start(): Promise<void>;
	stop(): Promise<void>;
}

/** What the live updates tell a new connection. */
export interface LiveConnectionOptions {
	/** Read on every (re)connect, so it's always this device's current session token. */
	accessToken(): string;
	/** The API answered 401: this device's session is no longer accepted. */
	onUnauthorized(): void;
	/** How long to wait before reconnect attempt `attempt` (0 for the first), or null to stop trying. */
	retryDelay(attempt: number): number | null;
}

/** Makes a connection (not started yet). Async, so the SignalR library only loads when it's needed. */
export type LiveConnectionFactory = (options: LiveConnectionOptions) => Promise<LiveConnection>;
