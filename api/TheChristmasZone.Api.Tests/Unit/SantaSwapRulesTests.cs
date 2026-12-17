using TheChristmasZone.Api.Features.SecretSanta;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>The draw here is one ring: a buys for b, b for c, and so on, and h for a.</summary>
public sealed class SantaSwapRulesTests
{
    private static readonly string[] People = ["a", "b", "c", "d", "e", "f", "g", "h"];

    private static List<GiftPair> Ring(int size) =>
        People.Take(size).Select((giver, index) => new GiftPair(giver, People[(index + 1) % size])).ToList();

    [Theory]
    [InlineData("b")] // a's own match: b would buy for b
    [InlineData("h")] // a's Secret Santa: a would buy for a
    public void A_swap_that_leaves_someone_buying_for_themselves_is_not_possible(string other)
    {
        Assert.False(SantaSwapRules.CanSwap(Ring(8), "a", other));
    }

    [Theory]
    [InlineData("c")] // b buys for c, and c would take over b
    [InlineData("g")] // h buys for a, and a would take over h
    public void A_swap_that_leaves_two_people_buying_for_each_other_is_not_possible(string other)
    {
        Assert.False(SantaSwapRules.CanSwap(Ring(8), "a", other));
    }

    [Theory]
    [InlineData("d")]
    [InlineData("e")]
    [InlineData("f")]
    public void Any_other_swap_is_possible_whoever_asks_and_keeps_the_draw_fair(string other)
    {
        var swapped = SantaSwapRules.Swap(Ring(8), "a", other);

        Assert.True(SantaSwapRules.CanSwap(Ring(8), "a", other));
        Assert.True(SantaSwapRules.CanSwap(Ring(8), other, "a"));
        Assert.True(SecretSantaPairingRules.IsValidDraw(swapped, People));
        Assert.All(SecretSantaPairingRules.GiftLoops(swapped), loop => Assert.True(loop.Count >= 3));
    }

    [Fact]
    public void Nobody_swaps_with_themselves_or_with_someone_outside_the_draw()
    {
        Assert.False(SantaSwapRules.CanSwap(Ring(8), "a", "a"));
        Assert.False(SantaSwapRules.CanSwap(Ring(8), "a", "nova"));
    }

    [Fact]
    public void A_ring_of_five_is_too_small_for_any_swap_and_six_is_enough()
    {
        Assert.All(People[1..5], other => Assert.False(SantaSwapRules.CanSwap(Ring(5), "a", other)));
        Assert.True(SantaSwapRules.CanSwap(Ring(6), "a", "d"));
    }
}