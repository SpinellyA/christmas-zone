namespace TheChristmasZone.Api.Features.Brackets;

/// <summary>
/// <c>PUT /api/admin/events/{slug}/bracket/matches/{matchId}</c>: who won. A null <see cref="WinnerSlug"/> undoes the match.
/// </summary>
public sealed record RecordMatchWinnerRequest
{
    public string Slug { get; init; } = "";
    public string MatchId { get; init; } = "";
    public string? WinnerSlug { get; init; }
}
