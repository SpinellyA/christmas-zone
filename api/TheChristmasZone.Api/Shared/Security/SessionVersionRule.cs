using System.Globalization;
using System.Security.Claims;

namespace TheChristmasZone.Api.Shared.Security;

/// <summary>The rule behind ending sessions: is this signed token still from the friend's current session version?</summary>
public static class SessionVersionRule
{
    /// <summary>
    /// A friend's token is accepted only while its <see cref="PartyClaims.SessionVersion"/> matches the version in the
    /// database. A token without a version, or for someone no longer on the guest list, is refused.
    /// The TV's display token names nobody, so a friend's code reset never ends it (it expires after 24 hours).
    /// </summary>
    /// <param name="user">Who signed the request.</param>
    /// <param name="currentVersion">The friend's version in the database, or null if they aren't there.</param>
    public static bool Accepts(ClaimsPrincipal user, int? currentVersion)
    {
        if (!IsFriend(user))
        {
            return true;
        }

        var claimed = user.FindFirst(PartyClaims.SessionVersion)?.Value;
        return currentVersion is { } current
            && int.TryParse(claimed, NumberStyles.None, CultureInfo.InvariantCulture, out var version)
            && version == current;
    }

    private static bool IsFriend(ClaimsPrincipal user) => user.HasClaim(claim => claim.Type == PartyClaims.Slug);
}
