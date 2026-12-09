namespace TheChristmasZone.Api.Features.Tab;

/// <summary>
/// The Tab: the shared bill for the potluck, worked out from the seats and who's in. All amounts are whole pesos.
///
/// <list type="number">
/// <item><b>Total</b> = the prices of the seats that are claimed and not waived.</item>
/// <item><b>Members</b> = the joined friends. <b>Fair share</b> = total ÷ members, rounded up to a whole peso.</item>
/// <item><b>Tanks.</b> A member may choose to pay a set amount (at least the fair share, at most the total). Tankers pay
/// their tank; the rest (total − tanks) is split evenly among everyone else. If tanks add up to more than the total
/// (the total shrank after they were set), the tankers' amounts are <b>scaled down</b> in proportion so they add up to
/// exactly the total, and everyone else pays nothing. A tank that has fallen below the fair share (the total grew) is
/// set aside: that member splits evenly with the others until they set a new one.</item>
/// <item><b>Rounding.</b> Splits are whole pesos; the pesos left over go one each to the first members in slug order,
/// so the shares always add up to exactly the total.</item>
/// <item><b>Net</b> = share − fronted, where fronted is what they already spent on seats they claimed and didn't waive.
/// Positive: they pay the Host's pot. Negative: the Host pays them back. The nets add up to zero.</item>
/// </list>
/// </summary>
public static class TabCalculator
{
    public static TabResult Calculate(IReadOnlyList<TabMemberInput> members, IReadOnlyList<TabSeat> seats)
    {
        var total = TotalOf(seats);
        var ordered = members.OrderBy(member => member.Slug, StringComparer.Ordinal).ToList();
        if (ordered.Count == 0)
        {
            return new TabResult(total, 0, []);
        }

        var fairShare = FairShareOf(total, ordered.Count);
        var tankers = ordered.Where(member => IsActiveTank(member.TankAmount, fairShare)).ToList();
        var others = ordered.Except(tankers).ToList();
        var tankTotal = tankers.Sum(member => (long)member.TankAmount!.Value);

        var shares = new Dictionary<string, int>();
        if (tankTotal > total)
        {
            // Scale the tanks down in proportion so they add up to exactly the total; the others pay nothing.
            var scaled = tankers.Select(member => (int)(member.TankAmount!.Value * (long)total / tankTotal)).ToList();
            var leftover = Distribute(total - scaled.Sum(), tankers.Count);
            for (var index = 0; index < tankers.Count; index++)
            {
                shares[tankers[index].Slug] = scaled[index] + leftover[index];
            }

            others.ForEach(member => shares[member.Slug] = 0);
        }
        else
        {
            tankers.ForEach(member => shares[member.Slug] = member.TankAmount!.Value);
            var remainder = total - (int)tankTotal;
            // Nobody left to split with only happens when everyone tanks, and then the tanks already cover the total.
            var splitAmong = others.Count > 0 ? others : tankers;
            var split = Split(remainder, splitAmong.Count);
            for (var index = 0; index < splitAmong.Count; index++)
            {
                shares[splitAmong[index].Slug] = shares.GetValueOrDefault(splitAmong[index].Slug) + split[index];
            }
        }

        var lines = ordered
            .Select(member =>
            {
                var fronted = FrontedBy(member.Slug, seats);
                var share = shares[member.Slug];
                return new TabLine(
                    member.Slug,
                    share,
                    fronted,
                    share - fronted,
                    member.TankAmount,
                    IsActiveTank(member.TankAmount, fairShare));
            })
            .ToList();

        return new TabResult(total, fairShare, lines);
    }

    /// <summary>The prices of the seats that are claimed and not waived.</summary>
    public static int TotalOf(IEnumerable<TabSeat> seats) => seats.Where(seat => seat.Counts).Sum(seat => seat.Price);

    /// <summary>The total split evenly, rounded up to a whole peso (0 with nobody on the tab).</summary>
    public static int FairShareOf(int total, int memberCount) =>
        memberCount == 0 ? 0 : (int)(((long)total + memberCount - 1) / memberCount);

    /// <summary>What this member already spent: the seats they claimed and didn't waive.</summary>
    public static int FrontedBy(string slug, IEnumerable<TabSeat> seats) =>
        seats.Where(seat => seat.Counts && seat.ClaimedBySlug == slug).Sum(seat => seat.Price);

    /// <summary>
    /// What's wrong with asking for this tank right now; null when it's fine. A tank is at least the current fair share
    /// (it's paying more, not less) and at most the whole total.
    /// </summary>
    public static string? TankProblem(int tankAmount, int total, int memberCount)
    {
        if (total <= 0)
        {
            return "There's nothing on the tab to tank yet.";
        }

        var fairShare = FairShareOf(total, memberCount);
        if (tankAmount < fairShare)
        {
            return $"A tank has to be at least the fair share (₱{fairShare}).";
        }

        return tankAmount > total ? $"A tank can't be more than the whole tab (₱{total})." : null;
    }

    private static bool IsActiveTank(int? tankAmount, int fairShare) => tankAmount is { } tank && tank >= 1 && tank >= fairShare;

    /// <summary>An amount split evenly between this many people; the extra pesos go to the first ones.</summary>
    private static List<int> Split(int amount, int people)
    {
        if (people == 0)
        {
            return [];
        }

        var each = amount / people;
        return Distribute(amount - each * people, people).Select(extra => each + extra).ToList();
    }

    /// <summary>Hands out a few leftover pesos, one each, to the first people in the list.</summary>
    private static List<int> Distribute(int leftover, int people) =>
        Enumerable.Range(0, people).Select(index => index < leftover ? 1 : 0).ToList();
}
