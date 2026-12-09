namespace TheChristmasZone.Api.Features.Location;

/// <summary>
/// The part of the venue the public pages show: its name and area. Matches the frontend's <c>VenueBasics</c> type.
/// Gate, parking and ride details stay behind sign-in in <see cref="VenueResponse"/>.
/// </summary>
public sealed record VenueBasicsResponse(string Name, string Address);
