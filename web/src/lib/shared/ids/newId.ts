let fallbackCounter = 0;

/** A unique id for new records (the C# code used Guid.NewGuid()). */
export function newId(): string {
	if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
		return crypto.randomUUID();
	}
	fallbackCounter++;
	return `id-${Date.now().toString(36)}-${fallbackCounter}`;
}
