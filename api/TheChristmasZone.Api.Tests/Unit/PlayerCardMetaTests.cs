using Microsoft.AspNetCore.Http;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Shared.WebApp;

namespace TheChristmasZone.Api.Tests.Unit;

/// <summary>A shared player card's preview, worded like the web app's playerCardMeta.ts.</summary>
public sealed class PlayerCardMetaTests
{
    [Theory]
    [InlineData("/participants/sky", "sky")]
    [InlineData("/participants/sky/", "sky")]
    [InlineData("/participants/Mika-The-Elf", "mika-the-elf")]
    public void Finds_the_slug_in_a_player_cards_address(string path, string expected) =>
        Assert.Equal(expected, PlayerCardMeta.SlugFrom(new PathString(path)));

    [Theory]
    [InlineData("/participants")]
    [InlineData("/participants/")]
    [InlineData("/participants/sky/photo")]
    [InlineData("/invite/abc")]
    [InlineData("/api/participants/sky")]
    [InlineData("/")]
    public void Other_addresses_are_not_player_cards(string path) =>
        Assert.Null(PlayerCardMeta.SlugFrom(new PathString(path)));

    [Fact]
    public void Someone_who_joined_is_officially_in()
    {
        var meta = PlayerCardMeta.For("Sky", "Sky Santos", ParticipantStatus.Joined, "TheChristmasZone 2026");

        Assert.Equal("Sky · TheChristmasZone 2026", meta.Title);
        Assert.Equal("Sky Santos is officially in for TheChristmasZone 2026.", meta.Description);
        Assert.Equal("profile", meta.Type);
    }

    [Fact]
    public void Someone_still_invited_is_invited()
    {
        var meta = PlayerCardMeta.For("Kai", "Kai Reyes", ParticipantStatus.Invited, "TheChristmasZone 2026");

        Assert.Equal("Kai · TheChristmasZone 2026", meta.Title);
        Assert.Equal("Kai Reyes is invited to TheChristmasZone 2026.", meta.Description);
    }

    [Fact]
    public void An_unknown_card_gets_the_party_itself()
    {
        var meta = PlayerCardMeta.Generic("TheChristmasZone 2026", "One house in Busay, one very long night.");

        Assert.Equal(new PageMeta("TheChristmasZone 2026", "One house in Busay, one very long night.", "website"), meta);
    }
}
