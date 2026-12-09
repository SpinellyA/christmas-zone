namespace TheChristmasZone.Api.Features.Awards;

/// <summary>
/// The superlatives, ported from web/src/lib/features/awards/awardSeed.ts. Just the categories: the guest list starts
/// empty, so nobody has won anything yet (no winner, no "why they won").
/// </summary>
public static class AwardSeed
{
    public static List<Award> Create()
    {
        string[] names =
        [
            "Most Festive Sweater",
            "Iciest Poker Face",
            "Warmest Heart",
            "Best Gift Wrapper",
            "Snowball MVP"
        ];

        return names
            .Select((name, index) => new Award { Position = index + 1, Name = name })
            .ToList();
    }
}
