using System.Security.Claims;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.LiveUpdates;

/// <summary>The groups a live-update connection joins, which decide which messages it gets.</summary>
public static class PartyHubGroups
{
    /// <summary>Every connection, the TV included: results and news.</summary>
    public const string Everyone = "everyone";

    /// <summary>Signed-in friends only (a token with a slug): Secret Santa, potluck and songs.</summary>
    public const string Friends = "friends";

    /// <summary>The TV's Party Mode display sessions. Nothing is sent only to the TV yet; it's here so it can be.</summary>
    public const string Display = "display";

    /// <summary>The groups for this caller: a friend, the TV, or (for any other token) none.</summary>
    public static IReadOnlyList<string> For(ClaimsPrincipal user)
    {
        if (user.HasClaim(claim => claim.Type == PartyClaims.Slug))
        {
            return [Everyone, Friends];
        }

        return user.IsInRole(PartyRoles.Display) ? [Everyone, Display] : [];
    }
}
