namespace TheChristmasZone.Api.Shared.Security;

/// <summary>
/// Named authorization policies. Every endpoint without <c>AllowAnonymous()</c> gets <see cref="SignedIn"/>
/// (Program.cs applies it to all of them); the others add extra requirements on top.
/// </summary>
public static class PartyPolicies
{
    /// <summary>
    /// A friend's session (a token with a slug), or the Party Mode display on a route marked
    /// <see cref="ShownOnPartyScreen"/>. See <see cref="PartyScreenAccess"/>.
    /// </summary>
    public const string SignedIn = "SignedIn";

    /// <summary>Only the Host: the Admin routes, and marking a song as played.</summary>
    public const string Host = "Host";
}
