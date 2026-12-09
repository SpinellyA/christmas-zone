using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>What a gamer tag may look like, how it's tidied, and the slug it gets.</summary>
public sealed class TagRulesTests
{
    [Theory]
    [InlineData("  Mika  ", "Mika")]
    [InlineData("Mika   the    Elf", "Mika the Elf")]
    [InlineData("\tSnow\nBall ", "Snow Ball")]
    [InlineData(null, "")]
    public void Tags_are_trimmed_and_inner_spaces_squashed(string? typed, string expected)
    {
        Assert.Equal(expected, TagRules.Normalize(typed));
    }

    [Theory]
    [InlineData("Mika")]
    [InlineData("xX_Sn0w_Xx")]
    [InlineData("Dr. Frost")]
    [InlineData("ice-man")]
    [InlineData("Ñiño")]
    [InlineData("Jo")]
    [InlineData("TwentyCharactersLong")]
    public void Good_tags_pass(string tag)
    {
        Assert.True(TagRules.IsValid(TagRules.Normalize(tag)));
    }

    [Theory]
    [InlineData("")]
    [InlineData("M")] // too short
    [InlineData("TwentyOneCharactersXX")] // too long
    [InlineData("...")] // no letter or digit
    [InlineData("Mika!")]
    [InlineData("<script>")]
    [InlineData("mika@home")]
    public void Bad_tags_fail(string tag)
    {
        Assert.False(TagRules.IsValid(TagRules.Normalize(tag)));
    }

    [Fact]
    public void Tags_compare_without_case_or_extra_spaces()
    {
        Assert.Equal(TagRules.KeyOf("Mika the Elf"), TagRules.KeyOf("  MIKA  the elf "));
        Assert.NotEqual(TagRules.KeyOf("Mika"), TagRules.KeyOf("Mika2"));
    }

    [Theory]
    [InlineData("Mika", "mika")]
    [InlineData("Mika the Elf", "mika-the-elf")]
    [InlineData("xX_Sn0w_Xx", "xx-sn0w-xx")]
    [InlineData("Dr. Frost", "dr-frost")]
    [InlineData("Ñiño", "nino")]
    [InlineData("--Ice--", "ice")]
    [InlineData("雪だるま", ParticipantSlugs.Fallback)] // nothing URL-safe left
    public void The_slug_is_the_tag_made_url_safe(string tag, string expected)
    {
        Assert.Equal(expected, ParticipantSlugs.BaseFor(tag));
    }

    [Fact]
    public void A_taken_slug_gets_the_next_free_number()
    {
        Assert.Equal("mika", ParticipantSlugs.FirstFree("mika", new HashSet<string>()));
        Assert.Equal("mika-2", ParticipantSlugs.FirstFree("mika", new HashSet<string> { "mika" }));
        Assert.Equal("mika-4", ParticipantSlugs.FirstFree("mika", new HashSet<string> { "mika", "mika-2", "mika-3" }));
    }
}
