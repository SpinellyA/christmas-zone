using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Tests.Infrastructure;
using TheChristmasZone.Api.Tests.TestData;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>The public guest list: joined and invited people, public profile fields only.</summary>
[Collection(ApiCollection.Name)]
public sealed class ParticipantEndpointsTests(PartyApiFactory factory)
{
    private readonly HttpClient _client = factory.CreateClient();

    [Fact]
    public async Task The_guest_list_has_the_joined_friends_and_the_invited_in_invite_order()
    {
        var everyone = await _client.GetFromJsonAsync<List<ParticipantResponse>>("/api/participants", ApiJson.Options);

        Assert.NotNull(everyone);
        Assert.Equal([.. TestFriends.JoinedSlugs, "nova"], everyone.Select(person => person.Slug));
        Assert.Equal(new ParticipantResponse("andi", "Andi", "Alpha Andi", null, ParticipantStatus.Joined, everyone[0].JoinedAt, TestFriends.ColorOf(TestFriends.Andi), false, null), everyone[0]);
        Assert.NotNull(everyone[0].JoinedAt);
        Assert.Equal(new ParticipantResponse("nova", "Nova", "Null Nova", null, ParticipantStatus.Invited, null, TestFriends.ColorOf(TestFriends.Nova), false, null), everyone[^1]);
    }

    [Fact]
    public async Task A_guest_list_entry_has_only_the_public_profile_fields()
    {
        using var json = JsonDocument.Parse(await _client.GetStringAsync("/api/participants"));
        var names = json.RootElement[0].EnumerateObject().Select(property => property.Name).ToHashSet();

        Assert.True(names.SetEquals(["slug", "tag", "fullName", "photoUrl", "status", "joinedAt", "color", "livesAtHouse", "location"]),
            $"Got: {string.Join(", ", names)}");
    }

    [Fact]
    public async Task Everyone_on_the_guest_list_has_a_different_glow_colour_that_glows_on_black()
    {
        var everyone = await _client.GetFromJsonAsync<List<ParticipantResponse>>("/api/participants", ApiJson.Options);

        Assert.All(everyone!, person => Assert.Matches("^#[0-9a-f]{6}$", person.Color));
        Assert.All(everyone!, person => Assert.True(GlowColor.ContrastOnBlack(person.Color) >= GlowColor.MinContrastOnBlack));
        Assert.Equal(everyone!.Count, everyone.Select(person => person.Color).Distinct().Count());
        // The Host was made by the API itself on startup, so got the first colour in the hand-out order.
        Assert.Equal(GlowPalette.AssignmentOrder[0], everyone[0].Color);
    }

    [Fact]
    public async Task Placed_friends_show_their_blurred_spot_and_area_and_the_House_people_show_none()
    {
        var everyone = (await _client.GetFromJsonAsync<List<ParticipantResponse>>("/api/participants", ApiJson.Options))!
            .ToDictionary(person => person.Slug);
        var mika = TestLocations.MikaPin;

        Assert.Equal(TestLocations.Blur.PublicLocationOf("mika", mika.Lat, mika.Lng, livesAtHouse: false), everyone["mika"].Location);
        Assert.False(string.IsNullOrEmpty(everyone["mika"].Location!.Area));
        Assert.All(TestLocations.AtTheHouse, slug =>
        {
            Assert.True(everyone[slug].LivesAtHouse);
            Assert.Null(everyone[slug].Location);
        });
        Assert.Null(everyone["andi"].Location); // the Host made at startup isn't placed
        Assert.Null(everyone["sam"].Location);
    }

    [Fact]
    public async Task A_friend_is_found_by_slug_whatever_the_casing()
    {
        var mika = await _client.GetFromJsonAsync<ParticipantResponse>("/api/participants/Mika", ApiJson.Options);

        Assert.NotNull(mika);
        Assert.Equal("Mika", mika.Tag);
        Assert.Equal("Mock Mika", mika.FullName);
    }

    [Fact]
    public async Task An_unknown_slug_is_not_found()
    {
        var response = await _client.GetAsync("/api/participants/nobody");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Someone_without_a_photo_has_no_photo_url_and_their_photo_is_a_404()
    {
        var mika = await _client.GetFromJsonAsync<ParticipantResponse>("/api/participants/mika", ApiJson.Options);

        Assert.Null(mika!.PhotoUrl);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync("/api/participants/mika/photo")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync("/api/participants/nobody/photo")).StatusCode);
    }
}
