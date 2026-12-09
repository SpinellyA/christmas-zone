namespace TheChristmasZone.Api.Features.Brackets;

/// <summary><c>PUT /api/admin/events/{slug}/bracket/entrants</c>: who's in the tournament (any order; the server seeds them).</summary>
public sealed record SetEntrantsRequest
{
    public string Slug { get; init; } = "";
    public IReadOnlyList<string> ParticipantSlugs { get; init; } = [];
}
