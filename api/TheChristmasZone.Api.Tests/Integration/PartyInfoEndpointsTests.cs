using System.Net.Http.Json;
using System.Text.Json;
using TheChristmasZone.Api.Features.Info;
using TheChristmasZone.Api.Features.Location;
using TheChristmasZone.Api.Features.Party;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>Party details, venue, info sections and FAQ.</summary>
[Collection(ApiCollection.Name)]
public sealed class PartyInfoEndpointsTests(PartyApiFactory factory) : IAsyncLifetime
{
    /// <summary>For the public routes.</summary>
    private readonly HttpClient _client = factory.CreateClient();

    /// <summary>For the routes only signed-in friends can read (Mika).</summary>
    private HttpClient _friend = null!;

    public async Task InitializeAsync() => _friend = await factory.CreateSignedInClientAsync();

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task Party_details_have_the_confirmed_date_in_UTC()
    {
        var party = await _client.GetFromJsonAsync<PartyDetailsResponse>("/api/party", ApiJson.Options);

        Assert.NotNull(party);
        Assert.Equal("TheChristmasZone 2026", party.Name);
        Assert.Equal(new DateTimeOffset(2026, 12, 26, 11, 0, 0, TimeSpan.Zero), party.StartsAt);
        Assert.Equal(new DateTimeOffset(2026, 12, 26, 19, 0, 0, TimeSpan.Zero), party.EndsAt);
        Assert.Equal("₱1,000", party.GiftBudget);
        Assert.Equal(4, party.SecretSantaRules.Count);
    }

    [Fact]
    public async Task Party_details_use_the_frontends_camelCase_names_and_hide_the_draw_state()
    {
        using var json = JsonDocument.Parse(await _client.GetStringAsync("/api/party"));
        var names = json.RootElement.EnumerateObject().Select(property => property.Name).ToHashSet();

        string[] expected =
        [
            "name", "shortName", "tagline", "startsAt", "endsAt", "isDateConfirmed", "secretSantaDrawOn",
            "wishlistLocksOn", "giftsDueAt", "exchangeAt", "awardsRevealAt", "giftBudget", "secretSantaRules"
        ];
        Assert.True(names.SetEquals(expected), $"Got: {string.Join(", ", names)}");
    }

    [Fact]
    public async Task Venue_is_the_TCZ_House()
    {
        var venue = await _friend.GetFromJsonAsync<VenueResponse>("/api/venue", ApiJson.Options);

        Assert.NotNull(venue);
        Assert.Equal("The TCZ House", venue.Name);
        Assert.Equal("Plaza Housing, Busay, Cebu City", venue.Address);
        Assert.Null(venue.HouseMapUrl); // the Host adds it in Admin
    }

    [Fact]
    public async Task The_public_venue_basics_are_just_the_name_and_address()
    {
        using var json = JsonDocument.Parse(await _client.GetStringAsync("/api/venue/basics"));
        var names = json.RootElement.EnumerateObject().Select(property => property.Name).ToHashSet();

        Assert.True(names.SetEquals(["name", "address"]), $"Got: {string.Join(", ", names)}");
        Assert.Equal("The TCZ House", json.RootElement.GetProperty("name").GetString());
    }

    [Fact]
    public async Task The_info_page_starts_empty_until_the_Host_writes_it()
    {
        var dressCode = await _client.GetFromJsonAsync<DressCodeResponse>("/api/info/dress-code", ApiJson.Options);
        var sections = await _friend.GetFromJsonAsync<List<InfoSectionResponse>>("/api/info/sections", ApiJson.Options);
        var faq = await _friend.GetFromJsonAsync<List<FaqItemResponse>>("/api/info/faq", ApiJson.Options);

        Assert.Null(dressCode?.Headline);
        Assert.Empty(sections!);
        Assert.Empty(faq!);
    }
}