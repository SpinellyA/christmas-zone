using System.Security.Claims;

namespace TheChristmasZone.Api.Shared.Security;

/// <summary>
/// Reads who is calling from their session token. Personal routes act on this slug only, never on a slug
/// the request supplies, so nobody can change someone else's wishlist, seat or vote.
/// </summary>
public static class SignedInFriend
{
    /// <summary>
    /// The caller's slug. Every signed-in route except those shown on the party screen already requires one
    /// (<see cref="PartyPolicies.SignedIn"/>), so a missing slug here is a bug, not a bad request.
    /// </summary>
    public static string SlugOf(ClaimsPrincipal user) =>
        user.FindFirst(PartyClaims.Slug)?.Value
        ?? throw new InvalidOperationException("This route needs a friend's session, but the token has no slug.");
}
