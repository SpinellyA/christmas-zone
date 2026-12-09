import type { Invitation } from './invitation.ts';
import type { SignInResult } from './signInResult.ts';

/** The two ways in: a personal invite link + code (joining), and tag + code (signing back in later). */
export interface JoinService {
	/** Whose invite link this is, for the invite page; null if the link doesn't match anyone. */
	getInvitation(token: string): Promise<Invitation | null>;
	/** "Please enter your invite code to join": the right code makes them officially in and signs them in. */
	joinWithCode(token: string, code: string): Promise<SignInResult>;
	/** Signing back in later with gamer tag + the same 6-digit code. */
	signIn(tag: string, code: string): Promise<SignInResult>;
}
