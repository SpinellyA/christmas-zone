namespace TheChristmasZone.Api.Tests.Infrastructure;

/// <summary>A clock the test moves by hand, for logic that depends on how much time has passed.</summary>
public sealed class ManualClock(DateTimeOffset start) : TimeProvider
{
    private DateTimeOffset _now = start;

    public override DateTimeOffset GetUtcNow() => _now;

    public void Advance(TimeSpan by) => _now += by;
}
