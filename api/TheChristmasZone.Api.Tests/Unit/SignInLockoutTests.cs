using TheChristmasZone.Api.Features.SignIn;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>The default rules: 5 wrong codes within 15 minutes lock that tag for 15 minutes.</summary>
public sealed class SignInLockoutTests
{
    private readonly ManualClock _clock = new(new DateTimeOffset(2026, 12, 1, 12, 0, 0, TimeSpan.Zero));
    private readonly SignInLockout _lockout;

    private static readonly string Mika = SignInLockout.KeyFor("mika");
    private static readonly string Sky = SignInLockout.KeyFor("sky");
    private static readonly string Nobody = SignInLockout.KeyFor("made up tag");

    public SignInLockoutTests()
    {
        _lockout = new SignInLockout(_clock, LockoutRules.Default);
    }

    private void FailTimes(string key, int times)
    {
        for (var i = 0; i < times; i++)
        {
            _lockout.RecordFailure(key);
        }
    }

    [Fact]
    public void Four_wrong_codes_do_not_lock_the_tag()
    {
        FailTimes(Mika, 4);

        Assert.Null(_lockout.LockedFor(Mika));
    }

    [Fact]
    public void The_fifth_wrong_code_locks_the_tag_for_15_minutes()
    {
        FailTimes(Mika, 5);

        Assert.Equal(TimeSpan.FromMinutes(15), _lockout.LockedFor(Mika));

        _clock.Advance(TimeSpan.FromMinutes(14));
        Assert.Equal(TimeSpan.FromMinutes(1), _lockout.LockedFor(Mika));
    }

    [Fact]
    public void The_lock_lifts_after_15_minutes_and_counting_starts_again()
    {
        FailTimes(Mika, 5);
        _clock.Advance(TimeSpan.FromMinutes(15));

        Assert.Null(_lockout.LockedFor(Mika));

        FailTimes(Mika, 1);
        Assert.Null(_lockout.LockedFor(Mika));
    }

    [Fact]
    public void The_right_code_clears_earlier_wrong_ones()
    {
        FailTimes(Mika, 4);
        _lockout.RecordSuccess(Mika);
        FailTimes(Mika, 4);

        Assert.Null(_lockout.LockedFor(Mika));
    }

    [Fact]
    public void Wrong_codes_older_than_the_window_are_forgotten()
    {
        FailTimes(Mika, 4);
        _clock.Advance(TimeSpan.FromMinutes(16));
        FailTimes(Mika, 4);

        Assert.Null(_lockout.LockedFor(Mika));
    }

    [Fact]
    public void Each_tag_is_counted_on_its_own()
    {
        FailTimes(Mika, 5);

        Assert.NotNull(_lockout.LockedFor(Mika));
        Assert.Null(_lockout.LockedFor(Sky));
    }

    [Fact]
    public void Tags_nobody_has_are_counted_and_locked_the_same_way()
    {
        FailTimes(Nobody, 5);

        Assert.NotNull(_lockout.LockedFor(Nobody));
    }
}
