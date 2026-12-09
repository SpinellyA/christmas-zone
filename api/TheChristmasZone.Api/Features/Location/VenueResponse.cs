namespace TheChristmasZone.Api.Features.Location;

/// <summary>Matches the frontend's <c>Venue</c> type (web/src/lib/features/location/venue.ts).</summary>
public sealed record VenueResponse(
    string Name,
    string Address,
    string HostContact,
    string Arrival,
    string Parking,
    string RideHailing,
    string Commute,
    string GoingHome,
    string NeedARide);
