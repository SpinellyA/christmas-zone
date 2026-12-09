using TheChristmasZone.Api.Features.Party;
using TheChristmasZone.Api.Shared.Time;

namespace TheChristmasZone.Api.Tests.Unit;

public sealed class PartyNightTests
{
    [Fact]
    public void Seven_pm_in_Manila_is_eleven_am_UTC_on_the_party_day()
    {
        Assert.Equal(new DateTimeOffset(2026, 12, 26, 11, 0, 0, TimeSpan.Zero), PartyNight.At(19, 0));
    }

    [Fact]
    public void Hours_before_noon_roll_over_to_the_next_morning()
    {
        // 3 AM on Dec 27 in Manila is 7 PM on Dec 26 in UTC.
        Assert.Equal(new DateTimeOffset(2026, 12, 26, 19, 0, 0, TimeSpan.Zero), PartyNight.At(3, 0));
    }

    [Fact]
    public void Times_are_stored_as_UTC()
    {
        Assert.Equal(TimeSpan.Zero, ManilaTime.At(2026, 12, 1, 20, 0).Offset);
    }

    [Fact]
    public void The_seeded_party_starts_at_7_pm_and_ends_at_3_am_the_next_morning()
    {
        var party = PartySeed.Create();

        Assert.Equal(TimeSpan.FromHours(8), party.EndsAt - party.StartsAt);
    }
}
