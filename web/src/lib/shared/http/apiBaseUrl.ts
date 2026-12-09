/**
 * Where the API lives, from the `VITE_API_URL` environment variable:
 * - a full address (e.g. "http://localhost:5300"): the API runs somewhere else;
 * - "/": the API serves this site from its own address (the hosted site), so every call is relative to the page:
 *   `/api/party`, `/hubs/party`, photo URLs as the API sends them.
 * Empty or unset means "no API": the app runs on its in-memory mock data, as it always has.
 * Vite bakes the value in when the dev server starts or the build runs, so set it before either.
 */
export function apiBaseUrl(): string | null {
	const configured: unknown = import.meta.env.VITE_API_URL;
	return typeof configured === 'string' && configured.trim() !== '' ? configured.trim() : null;
}
