namespace TheChristmasZone.Api.Features.Admin;

/// <summary>The TV's session token and when it stops working. The web app keeps it like a friend's token.</summary>
public sealed record DisplaySessionResponse(string AccessToken, DateTimeOffset ExpiresAt);
