namespace TheChristmasZone.Api.Features.Location;

/// <summary><c>PUT /api/admin/venue/house-map-url</c>: the map link to the house; null or blank removes it.</summary>
public sealed record SetHouseMapUrlRequest(string? HouseMapUrl);