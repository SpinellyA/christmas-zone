namespace TheChristmasZone.Api.Features.SignIn;

/// <summary>
/// How many wrong codes someone may enter before they're locked out, and for how long.
/// </summary>
/// <param name="MaxFailedAttempts">Wrong tries allowed within <paramref name="CountingWindow"/> before the lock.</param>
/// <param name="CountingWindow">Wrong tries older than this are forgotten.</param>
/// <param name="LockoutDuration">How long they stay locked out once the limit is reached.</param>
public sealed record LockoutRules(int MaxFailedAttempts, TimeSpan CountingWindow, TimeSpan LockoutDuration)
{
    /// <summary>5 wrong codes within 15 minutes lock that tag for 15 minutes.</summary>
    public static readonly LockoutRules Default = new(5, TimeSpan.FromMinutes(15), TimeSpan.FromMinutes(15));
}
