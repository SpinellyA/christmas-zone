namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// Checks that a Secret Santa draw is fair, and splits it into gift loops.
/// A port of web/src/lib/features/secret-santa/secretSantaPairingRules.ts.
/// </summary>
public static class SecretSantaPairingRules
{
    public static bool NobodyDrawsThemselves(IReadOnlyList<GiftPair> pairs) =>
        pairs.All(pair => pair.GiverSlug != pair.ReceiverSlug);

    /// <summary>No two people buy for each other (a loop of two would give both Santas away).</summary>
    public static bool NobodyTradesGifts(IReadOnlyList<GiftPair> pairs) =>
        !pairs.Any(pair => pairs.Contains(new GiftPair(pair.ReceiverSlug, pair.GiverSlug)));

    public static bool EveryoneGivesOnce(IReadOnlyList<GiftPair> pairs, IReadOnlyList<string> participantSlugs) =>
        HasEachExactlyOnce(pairs.Select(pair => pair.GiverSlug).ToList(), participantSlugs);

    public static bool EveryoneReceivesOnce(IReadOnlyList<GiftPair> pairs, IReadOnlyList<string> participantSlugs) =>
        HasEachExactlyOnce(pairs.Select(pair => pair.ReceiverSlug).ToList(), participantSlugs);

    public static bool IsValidDraw(IReadOnlyList<GiftPair> pairs, IReadOnlyList<string> participantSlugs) =>
        NobodyDrawsThemselves(pairs)
        && EveryoneGivesOnce(pairs, participantSlugs)
        && EveryoneReceivesOnce(pairs, participantSlugs);

    /// <summary>
    /// Follows giver to receiver to their receiver... until it gets back to the start.
    /// A valid draw splits into one or more closed loops; each loop comes back in gift order.
    /// </summary>
    public static List<List<string>> GiftLoops(IReadOnlyList<GiftPair> pairs)
    {
        var receiverOf = pairs.ToDictionary(pair => pair.GiverSlug, pair => pair.ReceiverSlug);
        var visited = new HashSet<string>();
        var loops = new List<List<string>>();

        foreach (var start in pairs.Select(pair => pair.GiverSlug))
        {
            if (visited.Contains(start))
            {
                continue;
            }

            var loop = new List<string>();
            string? current = start;
            while (current is not null && visited.Add(current))
            {
                loop.Add(current);
                current = receiverOf.GetValueOrDefault(current);
            }

            loops.Add(loop);
        }

        return loops;
    }

    private static bool HasEachExactlyOnce(IReadOnlyList<string> slugs, IReadOnlyList<string> expected) =>
        slugs.Count == expected.Count
        && slugs.Distinct().Count() == slugs.Count
        && expected.All(slugs.Contains);
}
