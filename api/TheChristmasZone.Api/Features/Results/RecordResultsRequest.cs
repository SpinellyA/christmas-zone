namespace TheChristmasZone.Api.Features.Results;

/// <summary><c>PUT /api/admin/events/{slug}/results</c>: the event from the route, the podium from the body.</summary>
public sealed record RecordResultsRequest
{
    public string Slug { get; init; } = "";
    public IReadOnlyList<PlacementInput> Placements { get; init; } = [];
}
