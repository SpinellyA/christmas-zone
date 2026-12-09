namespace TheChristmasZone.Api.Features.FriendLocations;

/// <summary>
/// The "Locations" section of the settings.
/// </summary>
/// <param name="BlurSecret">
/// The secret that decides each person's blur offset (see <see cref="LocationBlur"/>): at least 32 characters. Anyone with
/// it, the slug and the blurred point could work out the exact pin, so keep it as secret as the signing key. The
/// Development one is in appsettings.Development.json; anywhere real, set <c>Locations__BlurSecret</c> as a secret
/// environment variable. Changing it moves everyone's blurred light (to a new spot, still 250 to 450 m away).
/// </param>
public sealed record LocationSettings(string BlurSecret)
{
    public const string SectionName = "Locations";
    public const int MinSecretLength = 32;

    public const string MissingSecretMessage =
        "Set 'Locations:BlurSecret' to a secret of at least 32 characters, e.g. as the Locations__BlurSecret "
        + "environment variable (see api/README.md). It hides where friends live on the public map.";

    /// <summary>Reads the section; refuses to go on (so the API won't start) without a long enough secret.</summary>
    public static LocationSettings From(IConfiguration configuration)
    {
        var settings = configuration.GetSection(SectionName).Get<LocationSettings>();
        if (settings is null || string.IsNullOrWhiteSpace(settings.BlurSecret) || settings.BlurSecret.Length < MinSecretLength)
        {
            throw new InvalidOperationException(MissingSecretMessage);
        }

        return settings;
    }
}
