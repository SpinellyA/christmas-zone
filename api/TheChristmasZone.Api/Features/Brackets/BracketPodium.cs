namespace TheChristmasZone.Api.Features.Brackets;

/// <summary>
/// The podium a finished bracket earns: the champion 1st, the finalist 2nd, and both semi-final losers share 3rd
/// (there's no 3rd-place match). A semi-final that was a bye has no loser, and a 2-person bracket has no 3rd at all.
/// </summary>
public sealed record BracketPodium(string ChampionSlug, string RunnerUpSlug, IReadOnlyList<string> SharedThirdSlugs);
