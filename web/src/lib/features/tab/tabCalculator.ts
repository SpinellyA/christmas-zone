/**
 * The Tab's maths, the same as the API's `TabCalculator.cs`, so the mock data and the "what if I tank" preview give
 * the numbers the server will. All amounts are whole pesos.
 *
 * 1. Total = the prices of the seats that are claimed and not waived.
 * 2. Fair share = total ÷ members (the joined friends), rounded up.
 * 3. Tanks: a member may pay a set amount (at least the fair share, at most the total). The rest is split evenly among
 *    everyone else. Tanks adding up to more than the total are scaled down in proportion and the others pay nothing.
 *    A tank that has fallen below the fair share is set aside (that member splits evenly).
 * 4. Rounding: leftover pesos go one each to the first members in slug order, so shares add up to exactly the total.
 * 5. Net = share − fronted. Positive pays the pot, negative is paid back. Nets add up to zero.
 */

export interface TabMemberInput {
	readonly slug: string;
	readonly tankAmount: number | null;
}

export interface TabSeat {
	readonly price: number;
	readonly claimedBySlug: string | null;
	readonly waived: boolean;
}

export interface TabLine {
	readonly slug: string;
	readonly share: number;
	readonly fronted: number;
	readonly net: number;
	readonly tankAmount: number | null;
	readonly tankActive: boolean;
}

export interface TabResult {
	readonly total: number;
	readonly fairShare: number;
	/** In slug order. */
	readonly members: readonly TabLine[];
}

const counts = (seat: TabSeat) => seat.claimedBySlug !== null && !seat.waived;

export function totalOf(seats: readonly TabSeat[]): number {
	return seats.filter(counts).reduce((sum, seat) => sum + seat.price, 0);
}

export function fairShareOf(total: number, memberCount: number): number {
	return memberCount === 0 ? 0 : Math.floor((total + memberCount - 1) / memberCount);
}

export function frontedBy(slug: string, seats: readonly TabSeat[]): number {
	return seats
		.filter((seat) => counts(seat) && seat.claimedBySlug === slug)
		.reduce((sum, seat) => sum + seat.price, 0);
}

/** What's wrong with asking for this tank; null when it's fine. */
export function tankProblem(tankAmount: number, total: number, memberCount: number): string | null {
	if (total <= 0) {
		return "There's nothing on the tab to tank yet.";
	}
	const fairShare = fairShareOf(total, memberCount);
	if (tankAmount < fairShare) {
		return `A tank has to be at least the fair share (₱${fairShare}).`;
	}
	return tankAmount > total ? `A tank can't be more than the whole tab (₱${total}).` : null;
}

export function calculateTab(members: readonly TabMemberInput[], seats: readonly TabSeat[]): TabResult {
	const total = totalOf(seats);
	const ordered = [...members].sort((a, b) => compareOrdinal(a.slug, b.slug));
	if (ordered.length === 0) {
		return { total, fairShare: 0, members: [] };
	}

	const fairShare = fairShareOf(total, ordered.length);
	const isActive = (member: TabMemberInput) => isActiveTank(member.tankAmount, fairShare);
	const tankers = ordered.filter(isActive);
	const others = ordered.filter((member) => !isActive(member));
	const tankTotal = tankers.reduce((sum, member) => sum + member.tankAmount!, 0);

	const shares = new Map<string, number>();
	if (tankTotal > total) {
		const scaled = tankers.map((member) => Math.floor((member.tankAmount! * total) / tankTotal));
		const leftover = distribute(total - scaled.reduce((sum, amount) => sum + amount, 0), tankers.length);
		tankers.forEach((member, index) => shares.set(member.slug, scaled[index] + leftover[index]));
		others.forEach((member) => shares.set(member.slug, 0));
	} else {
		tankers.forEach((member) => shares.set(member.slug, member.tankAmount!));
		const splitAmong = others.length > 0 ? others : tankers;
		const split = splitEvenly(total - tankTotal, splitAmong.length);
		splitAmong.forEach((member, index) =>
			shares.set(member.slug, (shares.get(member.slug) ?? 0) + split[index])
		);
	}

	return {
		total,
		fairShare,
		members: ordered.map((member) => {
			const share = shares.get(member.slug) ?? 0;
			const fronted = frontedBy(member.slug, seats);
			return {
				slug: member.slug,
				share,
				fronted,
				net: share - fronted,
				tankAmount: member.tankAmount,
				tankActive: isActive(member)
			};
		})
	};
}

function isActiveTank(tankAmount: number | null, fairShare: number): boolean {
	return tankAmount !== null && tankAmount >= 1 && tankAmount >= fairShare;
}

function splitEvenly(amount: number, people: number): number[] {
	if (people === 0) {
		return [];
	}
	const each = Math.floor(amount / people);
	return distribute(amount - each * people, people).map((extra) => each + extra);
}

function distribute(leftover: number, people: number): number[] {
	return Array.from({ length: people }, (_, index) => (index < leftover ? 1 : 0));
}

/** The API sorts slugs ordinally (by character code), not by locale. */
function compareOrdinal(a: string, b: string): number {
	return a < b ? -1 : a > b ? 1 : 0;
}
