/** The API's messages by form field ("tag", "fullName", "photo"; "generalErrors" for the rest). */
export type FieldErrors = Readonly<Record<string, readonly string[]>>;

/**
 * The API said no to a write: a validation error (400), not allowed (403), not found (404), someone got there
 * first or it's locked (409)... `messages` holds the API's own words, already written for people to read.
 */
export class ApiProblem extends Error {
	readonly status: number;
	readonly messages: readonly string[];
	/** The same messages, by the field they're about. Field names start lower case, like the JSON. */
	readonly fieldErrors: FieldErrors;

	constructor(
		status: number,
		messages: readonly string[],
		description: string,
		fieldErrors: FieldErrors = {}
	) {
		super(description);
		this.name = 'ApiProblem';
		this.status = status;
		this.messages = messages;
		this.fieldErrors = fieldErrors;
	}

	/**
	 * Reads FastEndpoints' error answer, `{ statusCode, message, errors: { field: ["..."] } }`.
	 * Anything else (an empty 403, say) just has no messages.
	 */
	static async from(method: string, path: string, response: Response): Promise<ApiProblem> {
		const fieldErrors: Record<string, string[]> = {};
		try {
			const body = (await response.json()) as { errors?: Record<string, unknown> } | null;
			for (const [field, value] of Object.entries(body?.errors ?? {})) {
				const messages = (Array.isArray(value) ? value : []).filter(
					(message): message is string => typeof message === 'string'
				);
				if (messages.length > 0) {
					fieldErrors[lowerFirst(field)] = messages;
				}
			}
		} catch {
			// No JSON body: the status says enough.
		}
		return new ApiProblem(
			response.status,
			Object.values(fieldErrors).flat(),
			`${method} ${path} failed with ${response.status} ${response.statusText}`,
			fieldErrors
		);
	}
}

/** "FullName" and "fullName" are the same field. */
function lowerFirst(field: string): string {
	return field.charAt(0).toLowerCase() + field.slice(1);
}

/** What to tell someone when a write didn't work, in the site's voice. */
export function problemMessageOf(error: unknown): string {
	if (!(error instanceof ApiProblem)) {
		return "Couldn't reach the party server. Check your connection and try again.";
	}
	if (error.messages.length > 0) {
		return error.messages[0];
	}
	switch (error.status) {
		case 400:
			return "That didn't look right. Check it and try again.";
		case 401:
			return "You've been signed out. Sign in again with your tag and code.";
		case 403:
			return "That's not yours to change.";
		case 404:
			return "That's not there any more. Refresh and try again.";
		case 409:
			return 'Someone got there first. Refresh and try again.';
		case 429:
			return 'Too many tries for now. Wait a minute.';
		default:
			return "The party server didn't answer. Try again in a moment.";
	}
}
