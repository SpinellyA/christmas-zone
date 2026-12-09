namespace TheChristmasZone.Api.Shared.Security;

/// <summary>
/// The "Auth" section of the settings.
/// </summary>
/// <param name="JwtSigningKey">
/// The secret that signs session tokens: at least 32 characters. The Development one is in
/// appsettings.Development.json; anywhere real, set <c>Auth__JwtSigningKey</c> as a secret environment variable.
/// </param>
/// <param name="SessionLifetimeDays">How long a sign-in lasts before the invite code is needed again.</param>
/// <param name="DisplaySessionLifetimeHours">How long the TV's Party Mode session lasts (one party night, with room to spare).</param>
public sealed record AuthSettings(string JwtSigningKey, int SessionLifetimeDays = 14, int DisplaySessionLifetimeHours = 24)
{
    public const string SectionName = "Auth";

    public const string Issuer = "TheChristmasZone";
    public const string Audience = "TheChristmasZone.Web";

    public static AuthSettings From(IConfiguration configuration)
    {
        var settings = configuration.GetSection(SectionName).Get<AuthSettings>();
        if (settings is null || string.IsNullOrWhiteSpace(settings.JwtSigningKey) || settings.JwtSigningKey.Length < 32)
        {
            throw new InvalidOperationException(
                "Set 'Auth:JwtSigningKey' to a secret of at least 32 characters (see api/README.md).");
        }

        return settings;
    }
}
