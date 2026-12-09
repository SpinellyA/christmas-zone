namespace TheChristmasZone.Api.Features.Awards;

/// <summary>
/// The awards stay sealed until the ceremony (11:30 PM on the night), by the server's clock: until then nobody,
/// not even someone who changes their device's clock, can read the winners.
/// </summary>
public static class AwardSeal
{
    public static bool IsSealed(DateTimeOffset now, DateTimeOffset revealAt) => now < revealAt;
}
