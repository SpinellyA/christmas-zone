/** The longest wait between two tries: a TV that lost Wi-Fi is back within half a minute of it returning. */
export const MAX_RETRY_DELAY_MS = 30_000;

/**
 * How long to wait before reconnect attempt `attempt` (0, 1, 2...): straight away the first time, then
 * 2, 4, 8 and 16 seconds, then every 30 seconds for as long as it takes.
 */
export function liveRetryDelay(attempt: number): number {
	return attempt === 0 ? 0 : Math.min(MAX_RETRY_DELAY_MS, 1_000 * 2 ** attempt);
}
