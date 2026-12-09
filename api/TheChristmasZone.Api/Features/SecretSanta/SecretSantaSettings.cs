namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>The "SecretSanta" section of the settings.</summary>
/// <param name="CheckEverySeconds">
/// How often the automatic draw and reveal are checked. 0 switches the automatic schedule off (the tests do, except the
/// one that tests it).
/// </param>
public sealed record SecretSantaSettings(int CheckEverySeconds = 30)
{
    public const string SectionName = "SecretSanta";

    public bool IsEnabled => CheckEverySeconds > 0;
    public TimeSpan CheckEvery => TimeSpan.FromSeconds(CheckEverySeconds);

    public static SecretSantaSettings From(IConfiguration configuration) =>
        configuration.GetSection(SectionName).Get<SecretSantaSettings>() ?? new SecretSantaSettings();
}
