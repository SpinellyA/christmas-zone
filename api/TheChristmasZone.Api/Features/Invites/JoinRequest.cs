namespace TheChristmasZone.Api.Features.Invites;

/// <summary><c>POST /api/invites/{token}/join</c>: the link's token (from the route) and the 6-digit code (in the body).</summary>
public sealed record JoinRequest
{
    public string Token { get; init; } = "";
    public string? Code { get; init; }
}
