import { CODE_LENGTH } from '#lib/features/join/codeDigits.ts';

/**
 * A made-up 6-digit code for the demo's invites (leading zeros count, like the real ones). On the mock data any
 * six digits sign you in, so this one is only for show; the real codes are made by the API.
 */
export function demoInviteCode(random: () => number = Math.random): string {
	return Math.floor(random() * 10 ** CODE_LENGTH)
		.toString()
		.padStart(CODE_LENGTH, '0');
}
