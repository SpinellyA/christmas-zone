using System.Net;
using System.Net.Http.Json;
using TheChristmasZone.Api.Features.SignIn;
using TheChristmasZone.Api.Tests.Infrastructure;
using TheChristmasZone.Api.Tests.TestData;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>Invite links, codes, Secret Santa matches and wishlists must never leak, even to signed-in friends.</summary>
[Collection(ApiCollection.Name)]
public sealed class PrivacyTests(PartyApiFactory factory) : IAsyncLifetime
{
    private HttpClient _client = null!;

    public async Task InitializeAsync() => _client = await factory.CreateSignedInClientAsync();

    public Task DisposeAsync() => Task.CompletedTask;

    [Theory]
    [InlineData("/api/participants")]
    [InlineData("/api/participants/mika")]
    [InlineData("/api/leaderboard")]
    [InlineData("/api/participants/nova")]
    [InlineData("/api/invites/mika-elf")]
    [InlineData("/api/invites/nova-wish")]
    public async Task Responses_about_people_never_include_their_invite_link_or_code(string url)
    {
        var json = await _client.GetStringAsync(url);

        Assert.DoesNotContain("token", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("mika-elf", json);
        Assert.DoesNotContain("nova-wish", json);
        Assert.DoesNotContain("code", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain(PartyApiFactory.TestCode, json);
        Assert.DoesNotContain("isHost", json, StringComparison.OrdinalIgnoreCase);
    }

    /// <summary>Mika and Bea have exact pins in the test data; only their blurred spots may ever go out.</summary>
    private static void AssertNoExactPins(string json)
    {
        foreach (var pin in TestLocations.Pins.Values)
        {
            Assert.All(TestLocations.ExactNumbers(pin), exact => Assert.DoesNotContain(exact, json));
        }

        Assert.DoesNotContain("exact", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("homeLat", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("homeLng", json, StringComparison.OrdinalIgnoreCase);
    }

    [Theory]
    [InlineData("/api/participants")]
    [InlineData("/api/participants/mika")]
    [InlineData("/api/participants/bea")]
    [InlineData("/api/leaderboard")]
    public async Task Responses_about_people_never_include_an_exact_home_pin(string url)
    {
        var json = await _client.GetStringAsync(url);

        AssertNoExactPins(json);
        Assert.Contains("\"location\":{", json); // the blurred spot is there
    }

    [Fact]
    public async Task The_TVs_leaderboard_never_includes_an_exact_home_pin()
    {
        var tv = await factory.CreateDisplayClientAsync();

        AssertNoExactPins(await tv.GetStringAsync("/api/leaderboard"));
    }

    [Fact]
    public async Task A_sessions_viewer_has_only_the_blurred_spot()
    {
        var response = await factory.CreateClient().PostAsJsonAsync("/api/session", new CreateSessionRequest("Mika", PartyApiFactory.TestCode));
        var json = await response.Content.ReadAsStringAsync();
        var session = System.Text.Json.JsonSerializer.Deserialize<SessionResponse>(json, ApiJson.Options)!;
        var pin = TestLocations.MikaPin;

        AssertNoExactPins(json);
        Assert.Equal(TestLocations.Blur.PublicLocationOf("mika", pin.Lat, pin.Lng, livesAtHouse: false), session.Viewer.Location);
    }

    [Fact]
    public async Task The_invite_page_gets_only_the_tag_photo_and_status()
    {
        using var json = System.Text.Json.JsonDocument.Parse(await factory.CreateClient().GetStringAsync("/api/invites/nova-wish"));
        var names = json.RootElement.EnumerateObject().Select(property => property.Name).ToHashSet();

        Assert.True(names.SetEquals(["tag", "photoUrl", "status"]), $"Got: {string.Join(", ", names)}");
        Assert.Equal("Nova", json.RootElement.GetProperty("tag").GetString());
        Assert.Equal("Invited", json.RootElement.GetProperty("status").GetString());
    }

    [Fact]
    public async Task An_unknown_invite_link_is_a_plain_404()
    {
        var response = await factory.CreateClient().GetAsync("/api/invites/not-a-real-link");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task The_invite_page_lookup_is_limited_to_20_a_minute_from_one_IP()
    {
        var client = factory.CreateClient();
        for (var attempt = 1; attempt <= 20; attempt++)
        {
            Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/api/invites/guess-{attempt}")).StatusCode);
        }

        var twentyFirst = await client.GetAsync("/api/invites/mika-elf");

        Assert.Equal(HttpStatusCode.TooManyRequests, twentyFirst.StatusCode);
    }

    [Theory]
    [InlineData("/api/secret-santa/pairings")] // there is no such route
    [InlineData("/api/secret-santa/ring")] // the whole draw stays hidden until the Host reveals it
    public async Task Nobody_can_read_the_whole_draw_before_the_reveal(string url)
    {
        var response = await _client.GetAsync(url);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Mika_can_read_only_her_own_and_her_matchs_wishlist()
    {
        // In the seed Mika buys for Sky.
        Assert.Equal(HttpStatusCode.OK, (await _client.GetAsync("/api/wishlists/mika")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await _client.GetAsync("/api/wishlists/sky")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await _client.GetAsync("/api/wishlists/dex")).StatusCode);
    }

    [Fact]
    public async Task The_match_answer_names_only_Mikas_own_match()
    {
        var json = await _client.GetStringAsync("/api/secret-santa/match");

        Assert.Equal("""{"receiverSlug":"sky"}""", json);
    }
}
