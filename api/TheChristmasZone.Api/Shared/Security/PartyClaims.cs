namespace TheChristmasZone.Api.Shared.Security;

/// <summary>The names of the facts a session token carries about who signed in.</summary>
public static class PartyClaims
{
    /// <summary>The participant's slug, e.g. "mika".</summary>
    public const string Slug = "slug";

    /// <summary>Their gamer tag when the token was signed, e.g. "Mika".</summary>
    public const string Name = "name";

    /// <summary>
    /// The friend's session version when the token was signed. Resetting their invite code bumps the version
    /// in the database, which ends every token signed before (see <see cref="SessionVersions"/>).
    /// </summary>
    public const string SessionVersion = "sv";

    /// <summary>The claim FastEndpoints reads roles from.</summary>
    public const string Role = "role";
}
