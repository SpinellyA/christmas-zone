using TheChristmasZone.Api.Tests.TestData;
using TheChristmasZone.Api.Features.SecretSanta;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>The same cases as the frontend's secretSanta.test.ts, against the C# port of the rules.</summary>
public sealed class SecretSantaPairingRulesTests
{
    private static readonly List<string> Everyone = TestFriends.JoinedSlugs.ToList();

    private static List<GiftPair> SeedDraw() =>
        TestSantaDraw.Pairs.Select(pair => new GiftPair(pair.Giver, pair.Receiver)).ToList();

    private static GiftPair Pair(string giver, string receiver) => new(giver, receiver);

    [Fact]
    public void The_mock_draw_is_valid_and_one_ring_through_all_twelve()
    {
        var draw = SeedDraw();

        Assert.True(SecretSantaPairingRules.IsValidDraw(draw, Everyone));
        var loops = SecretSantaPairingRules.GiftLoops(draw);
        Assert.Single(loops);
        Assert.Equal(12, loops[0].Count);
    }

    [Fact]
    public void Two_separate_loops_come_back_as_two()
    {
        var loops = SecretSantaPairingRules.GiftLoops(
            [Pair("a", "b"), Pair("b", "a"), Pair("c", "d"), Pair("d", "c")]);

        Assert.Equal(2, loops.Count);
    }

    [Fact]
    public void A_single_ring_comes_back_in_gift_order()
    {
        var loops = SecretSantaPairingRules.GiftLoops([Pair("a", "b"), Pair("b", "c"), Pair("c", "a")]);

        Assert.Equal(["a", "b", "c"], Assert.Single(loops));
    }

    [Fact]
    public void Drawing_yourself_is_invalid()
    {
        List<GiftPair> draw = [Pair("andi", "andi"), Pair("bea", "bea")];

        Assert.False(SecretSantaPairingRules.NobodyDrawsThemselves(draw));
        Assert.False(SecretSantaPairingRules.IsValidDraw(draw, ["andi", "bea"]));
    }

    [Fact]
    public void Giving_twice_or_receiving_twice_is_invalid()
    {
        List<GiftPair> draw = [Pair("andi", "bea"), Pair("andi", "dana"), Pair("dana", "bea")];
        List<string> people = ["andi", "bea", "dana"];

        Assert.False(SecretSantaPairingRules.EveryoneGivesOnce(draw, people));
        Assert.False(SecretSantaPairingRules.EveryoneReceivesOnce(draw, people));
    }

    [Fact]
    public void Leaving_someone_out_is_invalid()
    {
        Assert.False(SecretSantaPairingRules.IsValidDraw(
            [Pair("andi", "bea"), Pair("bea", "andi")], ["andi", "bea", "dana"]));
    }
}
