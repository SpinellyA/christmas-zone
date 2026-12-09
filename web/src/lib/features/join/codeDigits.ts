/** Every invite code is six digits, leading zeros included ("004213"). */
export const CODE_LENGTH = 6;

/**
 * Keeps digits only, at most six, so pasting "123 456", "123-456" or "Code: 123456" still gives a clean code.
 * A paste with more digits than that keeps the first six.
 */
export function cleanCode(typed: string): string {
	return typed.replace(/\D/g, '').slice(0, CODE_LENGTH);
}

export function isCodeComplete(code: string): boolean {
	return code.length === CODE_LENGTH && /^\d+$/.test(code);
}

/** How each box looks: filled, the one you're about to fill, or empty. */
export function codeBoxState(code: string, index: number): 'filled' | 'next' | 'empty' {
	if (index < code.length) {
		return 'filled';
	}
	return index === code.length ? 'next' : 'empty';
}
