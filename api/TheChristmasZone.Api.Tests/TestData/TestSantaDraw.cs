using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.SecretSanta;

namespace TheChristmasZone.Api.Tests.TestData;

/// <summary>A fixed test draw (giver to receiver): one ring through the twelve joined friends. Mika buys for Sky.</summary>
public static class TestSantaDraw
{
    public static readonly (string Giver, string Receiver)[] Pairs =
    [
        ("andi", "pia"),
        ("bea", "dex"),
        ("dana", "toni"),
        ("drew", "faye"),
        ("faye", "sam"),
        ("mika", "sky"),
        ("pia", "bea"),
        ("sam", "tala"),
        ("sky", "drew"),
        ("tala", "andi"),
        ("toni", "mika"),
        ("dex", "dana")
    ];

    public static List<SantaPairing> Create(IReadOnlyDictionary<string, Participant> participantsBySlug) =>
        Pairs
            .Select(pair => new SantaPairing
            {
                Giver = participantsBySlug[pair.Giver],
                Receiver = participantsBySlug[pair.Receiver]
            })
            .ToList();
}
