namespace TheChristmasZone.Api.Shared.Security;

/// <summary>
/// Named rate limits (ASP.NET Core rate limiting), counted per caller IP address.
/// Set up in <see cref="SecurityServiceExtensions"/>; endpoints opt in with <c>RequireRateLimiting(...)</c>.
/// </summary>
public static class RateLimitPolicies
{
    /// <summary>
    /// Code guesses: <c>POST /api/session</c> (tag + code) and <c>POST /api/invites/{token}/join</c>,
    /// 10 tries per minute per IP for each route.
    /// </summary>
    public const string SignIn = "sign-in";
    public const int SignInPermitsPerMinute = 10;

    /// <summary><c>GET /api/invites/{token}</c>: 20 lookups per minute per IP, so invite links can't be guessed quickly.</summary>
    public const string InviteLookup = "invite-lookup";
    public const int InviteLookupPermitsPerMinute = 20;
}
