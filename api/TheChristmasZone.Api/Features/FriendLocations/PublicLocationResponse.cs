namespace TheChristmasZone.Api.Features.FriendLocations;

/// <summary>
/// Where someone's light goes on the public map: their <b>blurred</b> point (never the exact pin) and the nearest
/// neighbourhood name to it.
/// </summary>
/// <param name="Lat">Blurred latitude, 4 decimals.</param>
/// <param name="Lng">Blurred longitude, 4 decimals.</param>
/// <param name="Area">The nearest well-known neighbourhood to the blurred point, e.g. "Banilad" (see <see cref="CebuAreas"/>).</param>
public sealed record PublicLocationResponse(double Lat, double Lng, string Area);
