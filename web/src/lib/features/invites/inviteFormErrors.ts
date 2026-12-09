import { ApiProblem, problemMessageOf } from '#lib/shared/http/apiProblem.ts';
import { fullNameProblem, tagProblem, type InviteForm } from './inviteForm.ts';
import { isGlowHex } from '#lib/features/participants/glowColor.ts';
import { photoFileProblem } from './photoFile.ts';

const COLOR_WRONG_SHAPE = 'A colour is # and six hex digits, like #4c9bff.';

/** What's wrong with an invite form, by field. `general` is anything that isn't about one field. */
export interface InviteFormErrors {
	readonly tag?: string;
	readonly fullName?: string;
	readonly photo?: string;
	readonly color?: string;
	readonly general?: string;
}

export function hasInviteFormErrors(errors: InviteFormErrors): boolean {
	return Object.values(errors).some((message) => message !== undefined);
}

/** The checks that can run before anything is sent. */
export function checkInviteForm(form: InviteForm): InviteFormErrors {
	return withoutEmpty({
		tag: tagProblem(form.tag),
		fullName: fullNameProblem(form.fullName),
		photo: form.photo ? photoFileProblem(form.photo) : null,
		color: form.color && !isGlowHex(form.color) ? COLOR_WRONG_SHAPE : null
	});
}

/**
 * Puts the API's refusal next to the field it's about. A 409 on an invite form is always "that tag is
 * already taken", so it goes under the tag; anything else that isn't about a field is `general`.
 */
export function inviteFormErrorsFrom(error: unknown): InviteFormErrors {
	if (!(error instanceof ApiProblem)) {
		return { general: problemMessageOf(error) };
	}
	const first = (field: string) => error.fieldErrors[field]?.[0] ?? null;
	const general = first('generalErrors');
	const errors = withoutEmpty({
		tag: first('tag') ?? (error.status === 409 ? general : null),
		fullName: first('fullName'),
		photo: first('photo'),
		color: first('color'),
		general: error.status === 409 ? null : general
	});
	return hasInviteFormErrors(errors) ? errors : { general: problemMessageOf(error) };
}

function withoutEmpty(
	errors: Partial<Record<keyof InviteFormErrors, string | null>>
): InviteFormErrors {
	return Object.fromEntries(
		Object.entries(errors).filter(([, message]) => typeof message === 'string')
	) as InviteFormErrors;
}
