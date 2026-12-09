namespace TheChristmasZone.Api.Features.SignIn;

/// <summary>The body of <c>POST /api/session</c>: their gamer tag (any casing) and their 6-digit invite code.</summary>
public sealed record CreateSessionRequest(string? Tag, string? Code);
