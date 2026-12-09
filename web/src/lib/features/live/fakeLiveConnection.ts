import type { LiveConnection, LiveConnectionFactory, LiveConnectionOptions } from './liveConnection.ts';

/**
 * A stand-in for a SignalR connection in tests: no socket, just a record of what happened, plus ways to play
 * the server's part (`emit` a message, `reconnect`, `closeForGood`).
 */
export class FakeLiveConnection implements LiveConnection {
	readonly options: LiveConnectionOptions;
	readonly #handlers = new Map<string, (payload?: unknown) => void>();
	#onReconnected = () => {};
	#onClose = () => {};
	isStarted = false;
	isStopped = false;
	/** Set to make `start()` fail, as it does when the API can't be reached. */
	failToStart = false;

	constructor(options: LiveConnectionOptions) {
		this.options = options;
	}

	on(event: string, handler: (payload?: unknown) => void): void {
		this.#handlers.set(event, handler);
	}

	onreconnected(callback: () => void): void {
		this.#onReconnected = callback;
	}

	onclose(callback: () => void): void {
		this.#onClose = callback;
	}

	async start(): Promise<void> {
		if (this.failToStart) {
			throw new Error('Failed to connect');
		}
		this.isStarted = true;
	}

	async stop(): Promise<void> {
		this.isStopped = true;
		this.#onClose(); // a real connection says it closed when it's stopped, too
	}

	/** The server sends a message. */
	emit(event: string, payload?: unknown): void {
		this.#handlers.get(event)?.(payload);
	}

	/** The connection dropped and came back by itself. */
	reconnect(): void {
		this.#onReconnected();
	}

	/** The connection gave up reconnecting. */
	closeForGood(): void {
		this.#onClose();
	}
}

/** A connection factory that hands out fakes and keeps every one it made, newest last. */
export function fakeLiveConnections(
	prepare: (connection: FakeLiveConnection) => void = () => {}
): LiveConnectionFactory & { made: FakeLiveConnection[] } {
	const made: FakeLiveConnection[] = [];
	const factory = async (options: LiveConnectionOptions) => {
		const connection = new FakeLiveConnection(options);
		prepare(connection);
		made.push(connection);
		return connection;
	};
	return Object.assign(factory, { made });
}
