using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>The colour maths: only #rrggbb, and too-dark colours are lifted until they glow on black (3:1).</summary>
public sealed class GlowColorTests
{
    [Theory]
    [InlineData("#4c9bff", true)]
    [InlineData("#4C9BFF", true)]
    [InlineData("  #4c9bff ", true)]
    [InlineData("#fff", false)]
    [InlineData("4c9bff", false)]
    [InlineData("#4c9bff00", false)]
    [InlineData("#12345g", false)]
    [InlineData("blue", false)]
    [InlineData("", false)]
    [InlineData(null, false)]
    public void Only_a_hash_and_six_hex_digits_is_a_colour(string? value, bool expected) =>
        Assert.Equal(expected, GlowColor.IsHex(value));

    [Theory]
    [InlineData("#000000", 0.0)]
    [InlineData("#ffffff", 1.0)]
    [InlineData("#ff0000", 0.2126)]
    [InlineData("#00ff00", 0.7152)]
    [InlineData("#0000ff", 0.0722)]
    public void Relative_luminance_follows_WCAG(string hex, double expected) =>
        Assert.Equal(expected, GlowColor.RelativeLuminance(hex), precision: 4);

    [Fact]
    public void Contrast_on_black_runs_from_1_to_21() =>
        Assert.Equal((1.0, 21.0), (GlowColor.ContrastOnBlack("#000000"), GlowColor.ContrastOnBlack("#ffffff")));

    [Fact]
    public void A_bright_colour_is_only_lower_cased()
    {
        Assert.Equal(new NormalizedGlowColor("#ff4d5e", false), GlowColor.Normalize("#FF4D5E"));
        Assert.Equal(new NormalizedGlowColor("#ffffff", false), GlowColor.Normalize(" #FFFFFF "));
    }

    [Theory]
    [InlineData("#000000")]
    [InlineData("#101010")]
    [InlineData("#595959")]
    public void Greys_too_dark_to_glow_are_lifted_to_the_darkest_grey_that_does(string grey) =>
        Assert.Equal(new NormalizedGlowColor("#5a5a5a", true), GlowColor.Normalize(grey));

    [Theory]
    [InlineData("#000080")]
    [InlineData("#0000ff")]
    [InlineData("#330000")]
    [InlineData("#1a0033")]
    [InlineData("#003300")]
    [InlineData("#3b4252")]
    public void A_dark_colour_is_lifted_just_enough_and_keeps_its_hue(string dark)
    {
        var lifted = GlowColor.Normalize(dark);

        Assert.True(lifted.WasBrightened);
        Assert.Matches("^#[0-9a-f]{6}$", lifted.Color);
        Assert.True(GlowColor.ContrastOnBlack(lifted.Color) >= GlowColor.MinContrastOnBlack);
        // Just enough: it lands right on the line, not far above it.
        Assert.True(GlowColor.ContrastOnBlack(lifted.Color) < 3.3, $"{dark} became {lifted.Color}");
        Assert.Equal(DominantChannel(dark), DominantChannel(lifted.Color));
    }

    [Fact]
    public void Pure_blue_stays_blue_when_lifted() =>
        Assert.Equal(new NormalizedGlowColor("#3131ff", true), GlowColor.Normalize("#0000ff"));

    [Fact]
    public void Every_palette_colour_already_glows_and_is_never_changed() =>
        Assert.All(GlowPalette.Colors, color => Assert.Equal(new NormalizedGlowColor(color, false), GlowColor.Normalize(color)));

    [Fact]
    public void Normalizing_anything_that_is_not_a_colour_throws() =>
        Assert.Throws<ArgumentException>(() => GlowColor.Normalize("navy"));

    private static int DominantChannel(string hex)
    {
        int[] channels = [Convert.ToInt32(hex[1..3], 16), Convert.ToInt32(hex[3..5], 16), Convert.ToInt32(hex[5..7], 16)];
        return Array.IndexOf(channels, channels.Max());
    }
}
