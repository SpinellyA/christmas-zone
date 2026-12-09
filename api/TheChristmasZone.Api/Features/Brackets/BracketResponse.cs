namespace TheChristmasZone.Api.Features.Brackets;

/// <summary>
/// A tournament's single-elimination bracket, worked out from its seeded entrants and the winners the Host recorded.
/// </summary>
/// <param name="EntrantSlugs">The entrants in seed order (seed 1 first). Random, drawn once when the Host set them.</param>
/// <param name="Size">The bracket's size: the entrants rounded up to a power of 2 (the gaps are byes).</param>
/// <param name="ChampionSlug">The final's winner, once decided.</param>
public sealed record BracketResponse(
    IReadOnlyList<string> EntrantSlugs,
    int Size,
    IReadOnlyList<BracketRoundResponse> Rounds,
    string? ChampionSlug)
{
    /// <summary>Every match, round by round.</summary>
    public IEnumerable<BracketMatchResponse> AllMatches() => Rounds.SelectMany(round => round.Matches);
}
