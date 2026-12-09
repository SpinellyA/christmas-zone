namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary><c>PUT /api/admin/secret-santa/draw-date</c>: when the server draws the names (UTC).</summary>
public sealed record SetDrawDateRequest(DateTimeOffset DrawAt);
