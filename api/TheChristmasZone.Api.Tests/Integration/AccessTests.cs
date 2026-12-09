using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FastEndpoints.Security;
using TheChristmasZone.Api.Features.Admin;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>Which routes anyone can read, which need a signed-in friend, and which need the Host.</summary>
[Collection(ApiCollection.Name)]
public sealed class AccessTests(PartyApiFactory factory)
{
    private readonly HttpClient _anonymous = factory.CreateClient();

    /// <summary>What the public pages (landing, guest list, player cards, the invite page) read.</summary>
    public static TheoryData<string> PublicRoutes =>
    [
        "/api/party",
        "/api/venue/basics",
        "/api/info/dress-code",
        "/api/participants",
        "/api/participants/mika",
        "/api/events",
        "/api/events/frozen-charades",
        "/api/invites/mika-elf"
    ];

    /// <summary>Everything else is for friends who have joined.</summary>
    public static TheoryData<string> SignedInRoutes =>
    [
        "/api/venue",
        "/api/info/sections",
        "/api/info/faq",
        "/api/game-results",
        "/api/tab",
        "/api/leaderboard",
        "/api/announcements"
    ];

    [Theory]
    [MemberData(nameof(PublicRoutes))]
    public async Task Public_routes_answer_without_signing_in(string url)
    {
        var response = await _anonymous.GetAsync(url);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Theory]
    [MemberData(nameof(SignedInRoutes))]
    public async Task Private_routes_refuse_anyone_not_signed_in(string url)
    {
        var response = await _anonymous.GetAsync(url);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [MemberData(nameof(SignedInRoutes))]
    public async Task Private_routes_answer_a_signed_in_friend(string url)
    {
        var mika = await factory.CreateSignedInClientAsync();

        var response = await mika.GetAsync(url);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task A_made_up_session_token_is_refused()
    {
        _anonymous.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", "not.a.token");

        var response = await _anonymous.GetAsync("/api/leaderboard");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task A_session_token_signed_with_another_key_is_refused()
    {
        var forged = JwtBearer.CreateToken(options =>
        {
            options.SigningKey = "someone-elses-key-that-is-long-enough-0123456789";
            options.Issuer = "TheChristmasZone";
            options.Audience = "TheChristmasZone.Web";
            options.ExpireAt = DateTime.UtcNow.AddDays(1);
            options.User.Claims.Add(("slug", "andi"));
            options.User.Roles.Add("host");
        });
        _anonymous.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", forged);

        var response = await _anonymous.GetAsync("/api/admin/ping");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Admin_refuses_anyone_not_signed_in()
    {
        var response = await _anonymous.GetAsync("/api/admin/ping");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Admin_refuses_a_signed_in_friend_who_is_not_the_Host()
    {
        var mika = await factory.CreateSignedInClientAsync(PartyApiFactory.Mika);

        var response = await mika.GetAsync("/api/admin/ping");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Admin_answers_the_Host()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        var ping = await andi.GetFromJsonAsync<AdminPingResponse>("/api/admin/ping", ApiJson.Options);

        Assert.Equal("andi", ping?.HostSlug);
    }
}
