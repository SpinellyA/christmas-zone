namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// Whether two friends can swap matches, worked out by trying it: afterwards nobody may be buying for themselves, and
/// no two people may be buying for each other. (A port lives in web/src/lib/features/secret-santa/santaSwapRules.ts.)
/// </summary>
public static class SantaSwapRules
{
    public static bool CanSwap(IReadOnlyList<GiftPair> pairs, string firstSlug, string secondSlug)
    {
        if (firstSlug == secondSlug
            || !pairs.Any(pair => pair.GiverSlug == firstSlug)
            || !pairs.Any(pair => pair.GiverSlug == secondSlug))
        {
            return false;
        }

        var swapped = Swap(pairs, firstSlug, secondSlug);
        return SecretSantaPairingRules.NobodyDrawsThemselves(swapped) && SecretSantaPairingRules.NobodyTradesGifts(swapped);
    }

    /// <summary>The draw with the two givers' receivers exchanged; everyone else keeps theirs.</summary>
    public static List<GiftPair> Swap(IReadOnlyList<GiftPair> pairs, string firstSlug, string secondSlug)
    {
        var firstReceiver = pairs.Single(pair => pair.GiverSlug == firstSlug).ReceiverSlug;
        var secondReceiver = pairs.Single(pair => pair.GiverSlug == secondSlug).ReceiverSlug;

        return pairs
            .Select(pair => pair.GiverSlug == firstSlug ? pair with { ReceiverSlug = secondReceiver }
                : pair.GiverSlug == secondSlug ? pair with { ReceiverSlug = firstReceiver }
                : pair)
            .ToList();
    }
}
