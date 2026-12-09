namespace TheChristmasZone.Api.Features.Brackets;

/// <summary>
/// One match of a bracket. <see cref="Id"/> ("r1m2" = round 1, match 2) is what
/// <c>PUT /api/admin/events/{slug}/bracket/matches/{matchId}</c> takes.
/// </summary>
/// <param name="PlayerASlug">Null while not known yet, or for the empty side of a bye.</param>
/// <param name="WinnerSlug">The recorded winner; for a bye, the player who goes through.</param>
public sealed record BracketMatchResponse(
    string Id,
    int Round,
    int Position,
    string? PlayerASlug,
    string? PlayerBSlug,
    string? WinnerSlug,
    BracketMatchStatus Status);
