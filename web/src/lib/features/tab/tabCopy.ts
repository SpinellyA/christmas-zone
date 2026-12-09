import { pesoText } from './pesos.ts';
import type { TabMember, TabStatus } from './tab.ts';

/** Your number, said the one honest way: who pays whom, and how much. */
export interface YourNumber {
	/** "You pay the pot", "The Host pays you back", "You're square". */
	readonly headline: string;
	/** The amount to show big; null when it's zero. */
	readonly amount: number | null;
	/** Which way the money goes, for the light beside it. */
	readonly direction: 'pay' | 'receive' | 'square';
}

export function yourNumberOf(net: number, isHost: boolean): YourNumber {
	if (net > 0) {
		return {
			headline: isHost ? 'Your own share of the pot' : 'You pay the pot',
			amount: net,
			direction: 'pay'
		};
	}
	if (net < 0) {
		return {
			headline: isHost ? 'You keep back from the pot' : 'The Host pays you back',
			amount: -net,
			direction: 'receive'
		};
	}
	return { headline: "You're square. Nothing changes hands.", amount: null, direction: 'square' };
}

/** "Your share ₱1,100 − what you fronted ₱400" as plain text, for screen readers and tests. */
export function breakdownText(member: Pick<TabMember, 'share' | 'fronted'>): string {
	return `Your share ${pesoText(member.share)} − what you fronted ${pesoText(member.fronted)}`;
}

/** The status word in everyone's list. Plain, never a scold. */
export function statusWordFor(status: TabStatus, agreementStale: boolean): string {
	if (status === 'Paid') {
		return 'Paid';
	}
	if (status === 'Agreed') {
		return agreementStale ? 'Agreed, number changed' : 'Agreed';
	}
	return 'Pending';
}

/** "Pays ₱1,100", "Gets ₱4,900 back", "Square". */
export function netWordFor(net: number): string {
	if (net > 0) {
		return `Pays ${pesoText(net)}`;
	}
	return net < 0 ? `Gets ${pesoText(-net)} back` : 'Square';
}
