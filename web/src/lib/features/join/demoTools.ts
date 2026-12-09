/**
 * The demo tools (the "pick who you are" picker and the "any six digits work" hints) let anyone in
 * without a real code. That's fine on the mock data, but against the real API they would be a back door,
 * so they only exist when there's no API address.
 */
export function demoToolsEnabled(apiBaseUrl: string | null): boolean {
	return apiBaseUrl === null;
}
