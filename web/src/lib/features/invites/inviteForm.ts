/** What the Host fills in to invite someone, or to edit them. */
export interface InviteForm {
	readonly tag: string;
	readonly fullName: string;
	/** A new photo, or null: none on a new invite, "keep the current one" on an edit. */
	readonly photo: File | null;
	/**
	 * Their glow colour (`#rrggbb`), or null: a new invite then gets a free palette colour, and an edit keeps theirs.
	 * A colour too dark to glow on black is brightened (see `normalizeGlowColor`).
	 */
	readonly color: string | null;
}

export const TAG_MIN_LENGTH = 2;
export const TAG_MAX_LENGTH = 20;
export const FULL_NAME_MAX_LENGTH = 60;

/** The tag as the API saves it: trimmed, with single spaces inside. */
export function tidyTag(tag: string): string {
	return tag.trim().replace(/\s+/g, ' ');
}

/** The same rule as the API's `TagRules`, checked here first so the Host hears about it straight away. */
export function tagProblem(tag: string): string | null {
	const tidy = tidyTag(tag);
	if (tidy.length === 0) {
		return 'Give them a tag, the name everyone knows them by.';
	}
	const fits =
		tidy.length >= TAG_MIN_LENGTH &&
		tidy.length <= TAG_MAX_LENGTH &&
		/^[\p{L}\p{N} _.-]+$/u.test(tidy) &&
		/[\p{L}\p{N}]/u.test(tidy);
	return fits
		? null
		: 'A tag is 2 to 20 characters: letters, digits, spaces, and _ - . (with at least one letter or digit).';
}

export function fullNameProblem(fullName: string): string | null {
	const tidy = fullName.trim();
	return tidy.length > 0 && tidy.length <= FULL_NAME_MAX_LENGTH
		? null
		: 'Fill in their full name (up to 60 characters).';
}

/** The multipart form the API reads: `tag`, `fullName` and, only when there's a new one, `photo` and `color`. */
export function inviteFormData(form: InviteForm): FormData {
	const data = new FormData();
	data.set('tag', tidyTag(form.tag));
	data.set('fullName', form.fullName.trim());
	if (form.photo) {
		data.set('photo', form.photo, form.photo.name);
	}
	if (form.color) {
		data.set('color', form.color);
	}
	return data;
}
