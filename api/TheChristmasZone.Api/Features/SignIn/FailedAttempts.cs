namespace TheChristmasZone.Api.Features.SignIn;

/// <summary>The wrong codes recorded for one person's tag (see <see cref="SignInLockout"/>).</summary>
/// <param name="Count">Wrong tries since <paramref name="FirstFailureAt"/>.</param>
/// <param name="FirstFailureAt">When the first of those tries happened.</param>
/// <param name="LockedUntil">Set once they're locked out; null while they aren't.</param>
public sealed record FailedAttempts(int Count, DateTimeOffset FirstFailureAt, DateTimeOffset? LockedUntil);
