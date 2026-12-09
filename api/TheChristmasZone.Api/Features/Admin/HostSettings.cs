namespace TheChristmasZone.Api.Features.Admin;

/// <summary>
/// The "Host" section of the settings: who the first Host is, for a database with no Host yet (see
/// <see cref="HostBootstrap"/>). In Development they're in appsettings.Development.json (test values only); anywhere
/// real, set <c>Host__Tag</c>, <c>Host__FullName</c> and <c>Host__Code</c> as environment variables or secrets.
/// </summary>
/// <param name="Tag">The Host's gamer tag, which they sign in with.</param>
/// <param name="FullName">The Host's full name, for the guest list.</param>
/// <param name="Code">The Host's 6-digit sign-in code. Only its hash is saved; change it from Admin afterwards.</param>
public sealed record HostSettings(string? Tag = null, string? FullName = null, string? Code = null)
{
    public const string SectionName = "Host";

    public bool IsComplete =>
        !string.IsNullOrWhiteSpace(Tag) && !string.IsNullOrWhiteSpace(FullName) && !string.IsNullOrWhiteSpace(Code);

    public static HostSettings From(IConfiguration configuration) =>
        configuration.GetSection(SectionName).Get<HostSettings>() ?? new HostSettings();
}
