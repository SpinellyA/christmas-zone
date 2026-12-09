/** The mock tab's lock, shared by the mock potluck (which refuses claim changes while it's on) and the mock tab. */
export class InMemoryTabLock {
	locked = false;
}
