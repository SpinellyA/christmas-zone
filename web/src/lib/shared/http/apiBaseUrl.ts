/**
 * Where the API lives, from the `VITE_API_URL` environment variable (e.g. "http://localhost:5300").
 * Empty or unset means "no API": the app runs on its in-memory mock data, as it always has.
 * Vite bakes the value in when the dev server starts or the build runs, so set it before either.
 */
export function apiBaseUrl(): string | null {
	const configured: unknown = import.meta.env.VITE_API_URL;
	return typeof configured === 'string' && configured.trim() !== '' ? configured.trim() : null;
}
