namespace TheChristmasZone.Api.Features.SignIn;

/// <summary>A freshly signed session token and when it stops working.</summary>
public sealed record IssuedSession(string AccessToken, DateTimeOffset ExpiresAt);
