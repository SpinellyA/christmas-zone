using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>New people get a distinct palette colour: the least-used one, then by slug once every colour is taken.</summary>
public sealed class GlowPaletteTests
{
    [Fact]
    public void The_palette_has_sixteen_different_colours_that_all_glow_on_black()
    {
        Assert.Equal(16, GlowPalette.Colors.Count);
        Assert.Equal(16, GlowPalette.Colors.Distinct().Count());
        Assert.All(GlowPalette.Colors, color => Assert.True(GlowColor.ContrastOnBlack(color) >= 4.5, color));
    }

    [Fact]
    public void The_hand_out_order_visits_every_colour_once() =>
        Assert.Equal(GlowPalette.Colors.Order(), GlowPalette.AssignmentOrder.Order());

    [Fact]
    public void Consecutive_colours_in_the_hand_out_order_are_far_apart_on_the_wheel() =>
        Assert.Equal(["#ff4d5e", "#4be36b", "#a066ff", "#ff9ebf"], GlowPalette.AssignmentOrder.Take(4));

    [Fact]
    public void The_first_person_gets_the_first_colour() =>
        Assert.Equal(GlowPalette.AssignmentOrder[0], GlowPalette.DefaultFor("andi", []));

    [Fact]
    public void Sixteen_people_in_a_row_get_sixteen_different_colours()
    {
        var given = new List<string>();
        for (var person = 0; person < 16; person++)
        {
            given.Add(GlowPalette.DefaultFor($"friend-{person}", given));
        }

        Assert.Equal(GlowPalette.AssignmentOrder, given);
    }

    [Fact]
    public void The_least_used_colour_wins_and_custom_colours_do_not_count()
    {
        var inUse = GlowPalette.AssignmentOrder.Where((_, index) => index != 5).Append("#123456").Append("#ABCDEF").ToList();

        Assert.Equal(GlowPalette.AssignmentOrder[5], GlowPalette.DefaultFor("next", inUse));
    }

    [Fact]
    public void A_colour_someone_freed_up_is_handed_out_again_first()
    {
        // Everyone has one colour, two people share the first one, so the first is the most used, not a candidate.
        List<string> inUse = [.. GlowPalette.AssignmentOrder, .. GlowPalette.AssignmentOrder.Skip(1)];

        Assert.Equal(GlowPalette.AssignmentOrder[0], GlowPalette.DefaultFor("anyone", inUse));
    }

    [Fact]
    public void Once_every_colour_is_taken_the_slug_picks_one_and_always_the_same_one()
    {
        var everyColourOnce = GlowPalette.AssignmentOrder.ToList();

        var first = GlowPalette.DefaultFor("mika", everyColourOnce);
        var again = GlowPalette.DefaultFor("MIKA", everyColourOnce);
        var picks = Enumerable.Range(0, 40).Select(n => GlowPalette.DefaultFor($"guest-{n}", everyColourOnce)).Distinct();

        Assert.Equal(first, again);
        Assert.Contains(first, GlowPalette.Colors);
        Assert.True(picks.Count() > 4, "Different slugs should spread over the palette.");
    }

    [Fact]
    public void The_slug_hash_is_FNV_1a()
    {
        Assert.Equal(0x811c9dc5u, GlowPalette.SlugHash(""));
        Assert.Equal(0xe40c292cu, GlowPalette.SlugHash("a"));
    }
}
