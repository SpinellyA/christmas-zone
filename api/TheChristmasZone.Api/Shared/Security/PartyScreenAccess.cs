using System.Security.Claims;

namespace TheChristmasZone.Api.Shared.Security;

/// <summary>The rule behind <see cref="PartyPolicies.SignedIn"/>: who may call a signed-in route.</summary>
public static class PartyScreenAccess
{
    /// <summary>
    /// A friend (a token naming a participant) may call any signed-in route. The Party Mode display may call only
    /// the routes labelled <see cref="ShownOnPartyScreen"/>. Anyone else may not.
    /// </summary>
    /// <param name="user">Who signed the request.</param>
    /// <param name="endpoint">The route being called, or null if it isn't known.</param>
    public static bool Allows(ClaimsPrincipal user, Endpoint? endpoint)
    {
        if (user.HasClaim(claim => claim.Type == PartyClaims.Slug))
        {
            return true;
        }

        return user.IsInRole(PartyRoles.Display)
            && endpoint?.Metadata.GetMetadata<ShownOnPartyScreen>() is not null;
    }
}
