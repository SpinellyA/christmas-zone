namespace TheChristmasZone.Api.Features.FriendLocations;

/// <summary>
/// <c>PUT /api/admin/participants/{slug}/location</c>. The body is exactly one of:
/// <c>{ "lat": 10.34, "lng": 123.91 }</c>, <c>{ "livesAtHouse": true }</c> or <c>{ "clear": true }</c>.
/// </summary>
public sealed record SetLocationRequest
{
    /// <summary>Whose location, from the route.</summary>
    public string Slug { get; init; } = "";

    public double? Lat { get; init; }
    public double? Lng { get; init; }
    public bool? LivesAtHouse { get; init; }
    public bool? Clear { get; init; }

    /// <summary>Which shape the body has. Anything mixed, partial or <c>false</c> is <see cref="LocationChangeKind.Unclear"/>.</summary>
    public LocationChangeKind Kind()
    {
        var hasPin = Lat is not null || Lng is not null;
        return (hasPin, LivesAtHouse, Clear) switch
        {
            (true, null, null) when Lat is not null && Lng is not null => LocationChangeKind.Pin,
            (false, true, null) => LocationChangeKind.LivesAtHouse,
            (false, null, true) => LocationChangeKind.Clear,
            _ => LocationChangeKind.Unclear
        };
    }
}
