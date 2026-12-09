namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// Draws the names: shuffles the people taking part into a random order, then each friend buys for the next one,
/// and the last buys for the first. That makes one single ring through everyone, so nobody draws themselves
/// and nobody is left in a little loop of two.
/// </summary>
public static class SecretSantaDraw
{
    /// <summary>
    /// Fewer than three isn't a secret: with two people, each one knows exactly who has them.
    /// </summary>
    public const int MinimumPeople = 3;

    /// <param name="participantSlugs">Everyone taking part (the joined friends); at least <see cref="MinimumPeople"/>.</param>
    /// <param name="random">Where the shuffle comes from. Tests pass a seeded one to get the same draw every time.</param>
    public static List<GiftPair> DrawRing(IReadOnlyList<string> participantSlugs, Random random)
    {
        if (participantSlugs.Count < MinimumPeople)
        {
            throw new ArgumentException($"A Secret Santa draw needs at least {MinimumPeople} people.", nameof(participantSlugs));
        }

        if (participantSlugs.Distinct().Count() != participantSlugs.Count)
        {
            throw new ArgumentException("Everyone can only be in the draw once.", nameof(participantSlugs));
        }

        var order = participantSlugs.ToArray();
        random.Shuffle(order);

        return order
            .Select((giver, index) => new GiftPair(giver, order[(index + 1) % order.Length]))
            .ToList();
    }
}
