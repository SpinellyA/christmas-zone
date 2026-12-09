import type { Tab } from './tab.ts';
import { calculateTab, tankProblem } from './tabCalculator.ts';

/** What a tank would do, worked out before it's saved. */
export interface TankPreview {
	/** Why the server would refuse it; null when it's fine. */
	readonly problem: string | null;
	/** Your net with this tank. */
	readonly yourNet: number;
	/** The lowest and highest share among everyone who isn't tanking (they differ by a peso at most). */
	readonly othersShare: { readonly low: number; readonly high: number } | null;
}

/**
 * Runs the tab's maths with your tank set to `amount` (null: back to an even split), everyone else's tanks as they
 * are, and the pot as it is. The pot lines are exactly the seats that count, so they're all the maths needs.
 */
export function tankPreview(tab: Tab, yourSlug: string, amount: number | null): TankPreview {
	const members = tab.members.map((member) => ({
		slug: member.participant.slug,
		tankAmount: member.participant.slug === yourSlug ? amount : member.tankAmount
	}));
	const seats = tab.potLines.map((line) => ({ price: line.price, claimedBySlug: line.claimedBy, waived: false }));
	const result = calculateTab(members, seats);
	const yours = result.members.find((line) => line.slug === yourSlug);
	const others = result.members.filter((line) => line.slug !== yourSlug && !line.tankActive);
	const shares = others.map((line) => line.share);
	return {
		problem: amount === null ? null : tankProblem(amount, result.total, members.length),
		yourNet: yours?.net ?? 0,
		othersShare: shares.length > 0 ? { low: Math.min(...shares), high: Math.max(...shares) } : null
	};
}
