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
        Assert.Equal(5, party.SecretSantaRules.Count);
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
    public async Task The_public_dress_code_is_the_dress_code_sections_headline()
    {
        var dressCode = await _client.GetFromJsonAsync<DressCodeResponse>("/api/info/dress-code", ApiJson.Options);

        Assert.Equal("Frost & Flannel.", dressCode?.Headline);
    }

    [Fact]
    public async Task Info_sections_come_in_page_order_with_a_null_headline_where_there_is_none()
    {
        var sections = await _friend.GetFromJsonAsync<List<InfoSectionResponse>>("/api/info/sections", ApiJson.Options);

        Assert.NotNull(sections);
        Assert.Equal(["Dress code", "What to bring", "House rules", "How the night works"], sections.Select(s => s.Title));
        Assert.Equal("Frost & Flannel.", sections[0].Headline);
        Assert.Null(sections[1].Headline);
        Assert.Equal("shopping-bag", sections[1].Icon);
    }

    [Fact]
    public async Task Faq_has_nine_questions_in_order()
    {
        var faq = await _friend.GetFromJsonAsync<List<FaqItemResponse>>("/api/info/faq", ApiJson.Options);

        Assert.NotNull(faq);
        Assert.Equal(9, faq.Count);
        Assert.Equal("What time should I arrive?", faq[0].Question);
        Assert.Equal("When does it end?", faq[^1].Question);
    }
}
