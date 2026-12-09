using TheChristmasZone.Api.Tests.TestData;
using TheChristmasZone.Api.Features.SecretSanta;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>The server-side draw: always one fair ring through everyone.</summary>
public sealed class SecretSantaDrawTests
{
    private static readonly List<string> Everyone = TestFriends.JoinedSlugs.ToList();

    [Theory]
    [InlineData(1)]
    [InlineData(7)]
    [InlineData(2026)]
    [InlineData(12345)]
    public void Every_draw_is_valid_and_one_single_ring(int seed)
    {
        var ring = SecretSantaDraw.DrawRing(Everyone, new Random(seed));

        Assert.True(SecretSantaPairingRules.IsValidDraw(ring, Everyone));
        var loops = SecretSantaPairingRules.GiftLoops(ring);
        Assert.Single(loops);
        Assert.Equal(Everyone.Count, loops[0].Count);
    }

    [Fact]
    public void Nobody_ever_draws_themselves_over_many_draws()
    {
        var random = new Random(42);

        for (var draw = 0; draw < 500; draw++)
        {
            Assert.True(SecretSantaPairingRules.NobodyDrawsThemselves(SecretSantaDraw.DrawRing(Everyone, random)));
        }
    }

    [Fact]
    public void Different_draws_give_different_rings()
    {
        var first = SecretSantaDraw.DrawRing(Everyone, new Random(1));
        var second = SecretSantaDraw.DrawRing(Everyone, new Random(2));

        Assert.NotEqual(first, second);
    }

    [Fact]
    public void Three_people_make_the_smallest_ring()
    {
        var ring = SecretSantaDraw.DrawRing(["andi", "bea", "dana"], new Random(3));

        Assert.Single(SecretSantaPairingRules.GiftLoops(ring));
        Assert.True(SecretSantaPairingRules.IsValidDraw(ring, ["andi", "bea", "dana"]));
    }

    [Theory]
    [InlineData(1)]
    [InlineData(2)] // with two, each would know exactly who has them
    public void Fewer_than_three_people_cannot_have_a_draw(int people)
    {
        var slugs = TestFriends.JoinedSlugs.Take(people).ToList();

        Assert.Throws<ArgumentException>(() => SecretSantaDraw.DrawRing(slugs, new Random(1)));
    }

    [Fact]
    public void The_same_person_twice_is_refused()
    {
        Assert.Throws<ArgumentException>(() => SecretSantaDraw.DrawRing(["andi", "bea", "andi"], new Random(1)));
    }
}
