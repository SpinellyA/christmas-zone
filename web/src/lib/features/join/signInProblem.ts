import type { SignInResult } from './signInResult.ts';

/** "15 minutes", "1 minute", or "a few minutes" when the API didn't say how long. */
export function lockoutWait(retryAfterSeconds: number | null): string {
	if (retryAfterSeconds === null || !Number.isFinite(retryAfterSeconds) || retryAfterSeconds <= 0) {
		return 'a few minutes';
	}
	const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
	return minutes === 1 ? '1 minute' : `${minutes} minutes`;
}

/**
 * What to tell someone whose sign-in didn't work, or null when it did.
 * `via` says which way in they used, so the wrong-code line points at the right thing to check.
 */
export function signInProblem(result: SignInResult, via: 'invite' | 'tag'): string | null {
	switch (result.outcome) {
		case 'wrong-code':
			return via === 'invite'
				? "That code didn't match. Check the message from the Host and try again."
				: "That tag and code don't match. Check both and try again.";
		case 'locked-out':
			return `Too many wrong codes. Try again in ${lockoutWait(result.retryAfterSeconds)}, or ask the Host.`;
		case 'unknown-invite':
			return "This invite link doesn't work any more. Ask the Host for a fresh one.";
		default:
			return null;
	}
}
