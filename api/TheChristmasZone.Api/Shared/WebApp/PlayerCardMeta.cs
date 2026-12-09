using System.Text.RegularExpressions;
using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Shared.WebApp;

/// <summary>
/// The link preview of a shared player card (<c>/participants/{slug}</c>), worded exactly like the web app's
/// <c>web/src/lib/features/participants/playerCardMeta.ts</c>: "Sky · TheChristmasZone 2026" over
/// "Sky Santos is officially in for TheChristmasZone 2026."
/// </summary>
public static partial class PlayerCardMeta
{
    /// <summary>The slug in a player card's address (lower case), or null for any other address.</summary>
    public static string? SlugFrom(PathString path)
    {
        var match = PlayerCardPath().Match(path.Value ?? string.Empty);
        return match.Success ? match.Groups["slug"].Value.ToLowerInvariant() : null;
    }

    public static PageMeta For(string tag, string fullName, ParticipantStatus status, string partyName) => new(
        $"{tag} · {partyName}",
        status == ParticipantStatus.Joined
            ? $"{fullName} is officially in for {partyName}."
            : $"{fullName} is invited to {partyName}.",
        "profile");

    /// <summary>For a card nobody has (a wrong or removed slug): just the party, the way the landing page starts.</summary>
    public static PageMeta Generic(string partyName, string tagline) => new(partyName, tagline, "website");

    [GeneratedRegex("^/participants/(?<slug>[^/]+)/?$", RegexOptions.IgnoreCase)]
    private static partial Regex PlayerCardPath();
}
