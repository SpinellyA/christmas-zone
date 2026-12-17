using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.JsonWebTokens;
using TheChristmasZone.Api.Features.Admin;
using TheChristmasZone.Api.Features.SignIn;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>
/// Who may write: Host routes refuse everyone but the Host, personal routes need a friend, and the TV's display
/// session reads only what Party Mode shows.
/// </summary>
[Collection(WritesCollection.Name)]
public sealed class WriteAccessTests(PartyApiFactory factory)
{
    private static readonly string AnyId = Guid.NewGuid().ToString();

    /// <summary>Every Host-only route, with the method it answers.</summary>
    public static TheoryData<string, string> HostRoutes => new()
    {
        { "GET", "/api/admin/wishlists" },
        { "GET", "/api/admin/secret-santa/matches" },
        { "PUT", "/api/admin/party/dates" },
        { "PUT", "/api/admin/party/gift-budget" },
        { "PUT", "/api/admin/info" },
        { "PUT", "/api/admin/venue/house-map-url" },
        { "POST", "/api/admin/events" },
        { "PUT", "/api/admin/events/snowball-toss" },
        { "DELETE", "/api/admin/events/snowball-toss" },
        { "PUT", "/api/admin/events/order" },
        { "PUT", "/api/admin/events/snowball-toss/results" },
        { "DELETE", "/api/admin/events/snowball-toss/results" },
        { "PUT", "/api/admin/events/tekken-tournament/bracket/entrants" },
        { "PUT", "/api/admin/events/tekken-tournament/bracket/matches/r1m1" },
        { "PUT", $"/api/admin/potluck/seats/{AnyId}" },
        { "PUT", "/api/admin/tab/mika" },
        { "PUT", "/api/admin/tab/lock" },
        { "PUT", "/api/admin/secret-santa/draw-date" },
        { "POST", "/api/admin/announcements" },
        { "PUT", "/api/admin/secret-santa/state" },
        { "POST", "/api/admin/secret-santa/draw" },
        { "GET", "/api/admin/invites" },
        { "POST", "/api/admin/invites" },
        { "PUT", "/api/admin/invites/nova" },
        { "POST", "/api/admin/invites/nova/code" },
        { "POST", "/api/admin/invites/nova/link" },
        { "DELETE", "/api/admin/invites/nova" },
        { "POST", $"/api/songs/{AnyId}/played" },
        { "POST", "/api/admin/display-session" },
        { "GET", "/api/admin/ping" }
    };

    /// <summary>Routes for friends only: personal data, writes, and pages the TV doesn't show.</summary>
    public static TheoryData<string, string> FriendRoutes => new()
    {
        { "GET", "/api/secret-santa/state" },
        { "GET", "/api/secret-santa/match" },
        { "GET", "/api/secret-santa/ring" },
        { "GET", "/api/secret-santa/swaps" },
        { "POST", "/api/secret-santa/swaps" },
        { "POST", $"/api/secret-santa/swaps/{AnyId}/accept" },
        { "POST", $"/api/secret-santa/swaps/{AnyId}/decline" },
        { "DELETE", $"/api/secret-santa/swaps/{AnyId}" },
        { "GET", "/api/wishlists/mika" },
        { "POST", "/api/my/wishlist" },
        { "PUT", $"/api/my/wishlist/{AnyId}" },
        { "DELETE", $"/api/my/wishlist/{AnyId}" },
        { "GET", "/api/potluck" },
        { "POST", "/api/potluck/seats" },
        { "POST", $"/api/potluck/seats/{AnyId}/claim" },
        { "PUT", $"/api/potluck/seats/{AnyId}/claim" },
        { "DELETE", $"/api/potluck/seats/{AnyId}/claim" },
        { "DELETE", $"/api/potluck/seats/{AnyId}" },
        { "GET", "/api/tab" },
        { "PUT", "/api/tab/me" },
        { "GET", "/api/activity-ideas" },
        { "POST", "/api/activity-ideas" },
        { "PUT", $"/api/activity-ideas/{AnyId}/vote" },
        { "DELETE", $"/api/activity-ideas/{AnyId}/vote" },
        { "DELETE", $"/api/activity-ideas/{AnyId}" },
        { "GET", "/api/songs" },
        { "POST", "/api/songs" },
        { "PUT", $"/api/songs/{AnyId}/vote" },
        { "DELETE", $"/api/songs/{AnyId}/vote" },
        { "GET", "/api/awards" },
        { "GET", "/api/venue" },
        { "GET", "/api/info/sections" },
        { "GET", "/api/info/faq" }
    };

    /// <summary>What Party Mode reads besides the public routes.</summary>
    public static TheoryData<string> PartyScreenRoutes =>
    [
        "/api/leaderboard",
        "/api/game-results",
        "/api/announcements",
        "/api/events",
        "/api/events/frozen-charades",
        "/api/party",
        "/api/participants",
        "/api/venue/basics"
    ];

    private static HttpRequestMessage Request(string method, string url) => new(new HttpMethod(method), url)
    {
        Content = method is "GET" or "DELETE" ? null
            : IsInviteForm(method, url) ? InviteForms.Of("Sneaky", "Sneaky Snowman")
            : JsonContent.Create(new { })
    };

    /// <summary>Creating and editing an invite take a form (with a photo), like the Admin page sends, not JSON.</summary>
    private static bool IsInviteForm(string method, string url) =>
        (method, url) is ("POST", "/api/admin/invites") or ("PUT", "/api/admin/invites/nova");

    [Theory]
    [MemberData(nameof(HostRoutes))]
    public async Task Host_routes_refuse_anyone_not_signed_in(string method, string url)
    {
        var response = await factory.CreateClient().SendAsync(Request(method, url));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [MemberData(nameof(HostRoutes))]
    public async Task Host_routes_refuse_a_friend_who_is_not_the_Host(string method, string url)
    {
        var mika = await factory.CreateSignedInClientAsync();

        var response = await mika.SendAsync(Request(method, url));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [MemberData(nameof(HostRoutes))]
    public async Task Host_routes_refuse_the_party_screen(string method, string url)
    {
        var display = await factory.CreateDisplayClientAsync();

        var response = await display.SendAsync(Request(method, url));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [MemberData(nameof(FriendRoutes))]
    public async Task Friend_routes_refuse_anyone_not_signed_in(string method, string url)
    {
        var response = await factory.CreateClient().SendAsync(Request(method, url));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [MemberData(nameof(FriendRoutes))]
    public async Task Friend_routes_refuse_the_party_screen(string method, string url)
    {
        var display = await factory.CreateDisplayClientAsync();

        var response = await display.SendAsync(Request(method, url));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [MemberData(nameof(PartyScreenRoutes))]
    public async Task The_party_screen_reads_what_Party_Mode_shows(string url)
    {
        var display = await factory.CreateDisplayClientAsync();

        var response = await display.GetAsync(url);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task The_display_token_is_nobody_and_lasts_a_day()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        var response = await andi.PostAsync("/api/admin/display-session", null);
        var session = await response.Content.ReadFromJsonAsync<DisplaySessionResponse>(ApiJson.Options);
        var jwt = new JsonWebToken(session!.AccessToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("display", jwt.GetClaim("role").Value);
        Assert.DoesNotContain(jwt.Claims, claim => claim.Type == "slug");
        Assert.InRange(jwt.ValidTo - DateTime.UtcNow, TimeSpan.FromHours(23.9), TimeSpan.FromHours(24.1));
    }

    [Fact]
    public async Task The_Host_is_whoever_has_the_IsHost_flag()
    {
        await SetHostAsync("bea");
        try
        {
            var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
            var bea = await factory.CreateSignedInClientAsync("Bea");

            Assert.Equal(HttpStatusCode.Forbidden, (await andi.GetAsync("/api/admin/ping")).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await bea.GetAsync("/api/admin/ping")).StatusCode);
        }
        finally
        {
            await SetHostAsync("andi");
        }
    }

    [Fact]
    public async Task Nobody_gets_a_DJ_role_any_more()
    {
        var response = await factory.CreateClient()
            .PostAsJsonAsync("/api/session", new CreateSessionRequest("Pia", PartyApiFactory.TestCode));
        var session = await response.Content.ReadFromJsonAsync<SessionResponse>(ApiJson.Options);

        Assert.DoesNotContain(new JsonWebToken(session!.AccessToken).Claims, claim => claim.Type == "role");
        Assert.False(session.IsHost);
    }

    private async Task SetHostAsync(string slug)
    {
        await using var db = factory.CreateDbContext();
        await db.Participants.ExecuteUpdateAsync(person => person.SetProperty(p => p.IsHost, p => p.Slug == slug));
    }
}