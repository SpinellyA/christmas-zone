using System.Security.Claims;

namespace TheChristmasZone.Api.Shared.Security;

/// <summary>
/// For public routes that show more to people at the party: is the caller a signed-in friend or the TV?
/// (A public route still reads a session token if one is sent; an ended or forged one counts as nobody.)
/// </summary>
public static class PartyViewer
{
    public static bool IsFriendOrPartyScreen(ClaimsPrincipal user) =>
        user.HasClaim(claim => claim.Type == PartyClaims.Slug) || user.IsInRole(PartyRoles.Display);
}
