using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using TheChristmasZone.Api.Features.FriendLocations;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Tests.Infrastructure;
using TheChristmasZone.Api.Tests.TestData;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>
/// The Host places friends on the map (<c>PUT /api/admin/participants/{slug}/location</c>) and sees exact pins
/// (<c>GET /api/admin/locations</c>); everyone else only ever sees the blurred spot. Each test puts back what it changed.
/// </summary>
[Collection(WritesCollection.Name)]
public sealed class FriendLocationTests(PartyApiFactory factory) : IAsyncLifetime
{
    /// <summary>A pin with six decimals, so the exact numbers are easy to look for in any answer or log.</summary>
    private static readonly GeoPoint SamPin = new(10.317263, 123.894518); // Capitol Site

    private static string RouteFor(string slug) => $"/api/admin/participants/{slug}/location";

    private HttpClient _host = null!;

    public async Task InitializeAsync() => _host = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

    /// <summary>Puts every test friend back where <see cref="TestLocations"/> has them.</summary>
    public async Task DisposeAsync()
    {
        await using var db = factory.CreateDbContext();
        var everyone = await db.Participants.ToDictionaryAsync(person => person.Slug);
        foreach (var person in everyone.Values)
        {
            person.ClearHome();
        }

        TestLocations.ApplyTo(everyone);
        await db.SaveChangesAsync();
    }

    private async Task<ParticipantResponse> PublicCardOfAsync(string slug) =>
        (await factory.CreateClient().GetFromJsonAsync<ParticipantResponse>($"/api/participants/{slug}", ApiJson.Options))!;

    private Task<HttpResponseMessage> PinSamAsync() => _host.PutAsJsonAsync(RouteFor("sam"), new { lat = SamPin.Lat, lng = SamPin.Lng });

    [Fact]
    public async Task The_Host_drops_a_pin_and_gets_the_exact_and_the_blurred_spot_back()
    {
        var response = await PinSamAsync();
        var row = (await response.Content.ReadFromJsonAsync<AdminLocationResponse>(ApiJson.Options))!;
        var expected = TestLocations.Blur.PublicLocationOf("sam", SamPin.Lat, SamPin.Lng, livesAtHouse: false);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(("sam", "Sam", "Sample Sam", false), (row.Slug, row.Tag, row.FullName, row.LivesAtHouse));
        Assert.Equal((SamPin.Lat, SamPin.Lng), (row.ExactLat, row.ExactLng));
        Assert.Equal(expected, row.Location);
    }

    [Fact]
    public async Task The_public_guest_list_shows_only_the_blurred_spot_and_the_area()
    {
        await PinSamAsync();

        var json = await factory.CreateClient().GetStringAsync("/api/participants");
        var sam = (await factory.CreateClient().GetFromJsonAsync<List<ParticipantResponse>>("/api/participants", ApiJson.Options))!
            .Single(person => person.Slug == "sam");
        var blurred = TestLocations.Blur.Blur("sam", SamPin);

        Assert.Equal(new PublicLocationResponse(blurred.Lat, blurred.Lng, CebuAreas.NearestTo(blurred).Name), sam.Location);
        Assert.InRange(new GeoPoint(sam.Location!.Lat, sam.Location.Lng).DistanceMetersTo(SamPin), 250, 450);
        Assert.All(TestLocations.ExactNumbers(SamPin), exact => Assert.DoesNotContain(exact, json));
        Assert.DoesNotContain("exact", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("home", json, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Living_at_the_House_clears_the_pin_and_hides_the_location()
    {
        await PinSamAsync();

        var response = await _host.PutAsJsonAsync(RouteFor("sam"), new { livesAtHouse = true });
        var row = (await response.Content.ReadFromJsonAsync<AdminLocationResponse>(ApiJson.Options))!;
        var card = await PublicCardOfAsync("sam");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal((true, (double?)null, (double?)null, (PublicLocationResponse?)null), (row.LivesAtHouse, row.ExactLat, row.ExactLng, row.Location));
        Assert.True(card.LivesAtHouse);
        Assert.Null(card.Location);
    }

    [Fact]
    public async Task A_new_pin_takes_someone_out_of_the_House()
    {
        await _host.PutAsJsonAsync(RouteFor("sam"), new { livesAtHouse = true });

        await PinSamAsync();
        var card = await PublicCardOfAsync("sam");

        Assert.False(card.LivesAtHouse);
        Assert.NotNull(card.Location);
    }

    [Fact]
    public async Task Clearing_removes_both_the_pin_and_the_House()
    {
        await PinSamAsync();
        var fromPin = await _host.PutAsJsonAsync(RouteFor("sam"), new { clear = true });
        await _host.PutAsJsonAsync(RouteFor("sky"), new { livesAtHouse = true });
        var fromHouse = await _host.PutAsJsonAsync(RouteFor("sky"), new { clear = true });

        foreach (var response in new[] { fromPin, fromHouse })
        {
            var row = (await response.Content.ReadFromJsonAsync<AdminLocationResponse>(ApiJson.Options))!;
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.Equal((false, (double?)null, (double?)null, (PublicLocationResponse?)null), (row.LivesAtHouse, row.ExactLat, row.ExactLng, row.Location));
        }

        Assert.Null((await PublicCardOfAsync("sam")).Location);
        Assert.False((await PublicCardOfAsync("sky")).LivesAtHouse);
    }

    public static TheoryData<string> WrongShapes => new()
    {
        "{}",
        """{ "lat": 10.3 }""",
        """{ "lng": 123.9 }""",
        """{ "livesAtHouse": false }""",
        """{ "clear": false }""",
        """{ "lat": 10.3, "lng": 123.9, "livesAtHouse": true }""",
        """{ "lat": 10.3, "lng": 123.9, "clear": true }""",
        """{ "livesAtHouse": true, "clear": true }"""
    };

    [Theory]
    [MemberData(nameof(WrongShapes))]
    public async Task Anything_but_exactly_one_shape_is_a_400_and_changes_nothing(string body)
    {
        await PinSamAsync();

        var response = await _host.PutAsync(RouteFor("sam"), new StringContent(body, System.Text.Encoding.UTF8, "application/json"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains(SetLocationValidator.WrongShape, await ApiErrors.MessagesAsync(response));
        Assert.NotNull((await PublicCardOfAsync("sam")).Location);
    }

    [Theory]
    [InlineData(14.5995, 120.9842)] // Manila
    [InlineData(10.1999, 123.9000)]
    [InlineData(10.3000, 124.0501)]
    [InlineData(0, 0)]
    [InlineData(-10.33, -123.90)]
    public async Task A_pin_outside_Metro_Cebu_is_a_400_with_a_clear_message(double lat, double lng)
    {
        var response = await _host.PutAsJsonAsync(RouteFor("sam"), new { lat, lng });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains(MetroCebuBounds.OutsideMessage, await ApiErrors.MessagesAsync(response));
        Assert.Null((await PublicCardOfAsync("sam")).Location);
    }

    [Fact]
    public async Task An_unknown_slug_is_a_404()
    {
        var response = await _host.PutAsJsonAsync(RouteFor("nobody"), new { clear = true });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task The_Host_list_has_everyone_with_exact_pins_and_the_public_preview()
    {
        await PinSamAsync();

        var rows = (await _host.GetFromJsonAsync<List<AdminLocationResponse>>("/api/admin/locations", ApiJson.Options))!;
        var bySlug = rows.ToDictionary(row => row.Slug);

        Assert.Equal([.. TestFriends.JoinedSlugs, "nova"], rows.Select(row => row.Slug));
        Assert.Equal((TestLocations.MikaPin.Lat, TestLocations.MikaPin.Lng), (bySlug["mika"].ExactLat, bySlug["mika"].ExactLng));
        Assert.Equal(TestLocations.Blur.PublicLocationOf("mika", TestLocations.MikaPin.Lat, TestLocations.MikaPin.Lng, false), bySlug["mika"].Location);
        Assert.Equal((SamPin.Lat, SamPin.Lng), (bySlug["sam"].ExactLat, bySlug["sam"].ExactLng));
        Assert.True(bySlug["toni"].LivesAtHouse);
        Assert.Null(bySlug["toni"].Location);
        // The Host made at startup is unplaced.
        Assert.Equal((false, (double?)null, (PublicLocationResponse?)null), (bySlug["andi"].LivesAtHouse, bySlug["andi"].ExactLat, bySlug["andi"].Location));
        Assert.Equal(TestFriends.ColorOf(TestFriends.Andi), bySlug["andi"].Color);
        Assert.Equal(ParticipantStatus.Invited, bySlug["nova"].Status);
    }

    [Fact]
    public async Task The_Host_list_row_has_exactly_the_agreed_fields()
    {
        using var json = System.Text.Json.JsonDocument.Parse(await _host.GetStringAsync("/api/admin/locations"));
        var names = json.RootElement[0].EnumerateObject().Select(property => property.Name).ToHashSet();

        Assert.True(names.SetEquals(["slug", "tag", "fullName", "photoUrl", "color", "status", "livesAtHouse", "exactLat", "exactLng", "location"]),
            $"Got: {string.Join(", ", names)}");
    }

    [Fact]
    public async Task Nobody_signed_in_gets_401_and_friends_and_the_TV_get_403()
    {
        var anonymous = factory.CreateClient();
        var mika = await factory.CreateSignedInClientAsync();
        var tv = await factory.CreateDisplayClientAsync();

        foreach (var (client, expected) in new[] { (anonymous, HttpStatusCode.Unauthorized), (mika, HttpStatusCode.Forbidden), (tv, HttpStatusCode.Forbidden) })
        {
            Assert.Equal(expected, (await client.GetAsync("/api/admin/locations")).StatusCode);
            Assert.Equal(expected, (await client.PutAsJsonAsync(RouteFor("sam"), new { lat = SamPin.Lat, lng = SamPin.Lng })).StatusCode);
        }

        Assert.Null((await PublicCardOfAsync("sam")).Location);
    }

    [Fact]
    public async Task A_location_change_tells_everyone_the_guest_list_changed_with_just_the_slug()
    {
        await using var bea = await HubListener.ConnectAsync(factory.CreateHubConnection(await factory.SignInAsync("Bea")));

        await PinSamAsync();
        var heard = await bea.WaitForAsync(PartyHubEvents.GuestsChanged, message => message.PayloadJson!.Contains("sam"));

        Assert.Equal("""{"slug":"sam"}""", heard.PayloadJson);
        Assert.All(bea.Heard, message => Assert.All(TestLocations.ExactNumbers(SamPin),
            exact => Assert.DoesNotContain(exact, message.PayloadJson ?? "")));
    }

    [Fact]
    public async Task The_exact_pin_is_never_logged()
    {
        var logs = new ListLoggerProvider();
        await using var logged = factory.WithWebHostBuilder(builder => builder.ConfigureLogging(logging => logging
            .AddProvider(logs)
            .AddFilter<ListLoggerProvider>((string?)null, LogLevel.Trace)));
        var token = await factory.SignInAsync(PartyApiFactory.Andi);
        var host = logged.CreateClient();
        host.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);

        var put = await host.PutAsJsonAsync(RouteFor("sam"), new { lat = SamPin.Lat, lng = SamPin.Lng });
        await host.GetStringAsync("/api/admin/locations");
        await logged.CreateClient().GetStringAsync("/api/participants");

        Assert.Equal(HttpStatusCode.OK, put.StatusCode);
        Assert.NotEmpty(logs.Lines);
        Assert.All(logs.Lines, line => Assert.All(TestLocations.ExactNumbers(SamPin), exact => Assert.DoesNotContain(exact, line)));
    }
}
