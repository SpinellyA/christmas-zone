using System.Net;
using System.Net.Http.Json;
using Microsoft.IdentityModel.JsonWebTokens;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.SignIn;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>Signing back in with tag + code: the session token, and brute-force protection.</summary>
[Collection(ApiCollection.Name)]
public sealed class SignInEndpointsTests(PartyApiFactory factory)
{
    private readonly HttpClient _client = factory.CreateClient();

    private Task<HttpResponseMessage> SignInAsync(string? tag, string? code, HttpClient? client = null) =>
        (client ?? _client).PostAsJsonAsync("/api/session", new CreateSessionRequest(tag, code));

    /// <summary>Any six digits other than <see cref="PartyApiFactory.TestCode"/>.</summary>
    private const string WrongCode = "000000";

    [Fact]
    public async Task The_right_tag_and_code_give_a_session_with_the_viewers_public_profile()
    {
        var response = await SignInAsync(PartyApiFactory.Mika, PartyApiFactory.TestCode);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var session = await response.Content.ReadFromJsonAsync<SessionResponse>(ApiJson.Options);
        Assert.NotNull(session);
        Assert.Equal("mika", session.Viewer.Slug);
        Assert.Equal("Mika", session.Viewer.Tag);
        Assert.Equal("Mock Mika", session.Viewer.FullName);
        Assert.Equal(ParticipantStatus.Joined, session.Viewer.Status);
        Assert.False(session.IsHost);
        Assert.False(string.IsNullOrEmpty(session.AccessToken));
    }

    [Theory]
    [InlineData("mika")]
    [InlineData("MIKA")]
    [InlineData("  Mika ")]
    public async Task The_tag_is_found_whatever_the_casing_and_spaces(string tag)
    {
        var response = await SignInAsync(tag, PartyApiFactory.TestCode);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task The_session_token_names_the_friend_and_lasts_14_days()
    {
        var response = await SignInAsync(PartyApiFactory.Mika, PartyApiFactory.TestCode);
        var session = await response.Content.ReadFromJsonAsync<SessionResponse>(ApiJson.Options);

        var jwt = new JsonWebToken(session!.AccessToken);

        Assert.Equal("mika", jwt.GetClaim("slug").Value);
        Assert.Equal("Mika", jwt.GetClaim("name").Value);
        Assert.Equal("0", jwt.GetClaim("sv").Value);
        Assert.DoesNotContain(jwt.Claims, claim => claim.Type == "role");
        Assert.Equal("TheChristmasZone", jwt.Issuer);
        Assert.InRange(jwt.ValidTo - DateTime.UtcNow, TimeSpan.FromDays(13.9), TimeSpan.FromDays(14.1));
        Assert.Equal(session.ExpiresAt.UtcDateTime, jwt.ValidTo, TimeSpan.FromSeconds(1));
    }

    [Fact]
    public async Task The_Hosts_session_token_carries_the_host_role()
    {
        var response = await SignInAsync(PartyApiFactory.Andi, PartyApiFactory.TestCode);
        var session = await response.Content.ReadFromJsonAsync<SessionResponse>(ApiJson.Options);

        var jwt = new JsonWebToken(session!.AccessToken);

        Assert.True(session.IsHost);
        Assert.Equal("host", jwt.GetClaim("role").Value);
    }

    [Fact]
    public async Task A_wrong_code_and_an_unknown_tag_get_the_same_plain_401()
    {
        var wrongCode = await SignInAsync("Dana", WrongCode);
        var unknownTag = await SignInAsync("Rudolph", PartyApiFactory.TestCode);

        Assert.Equal(HttpStatusCode.Unauthorized, wrongCode.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, unknownTag.StatusCode);
        Assert.Equal(await wrongCode.Content.ReadAsStringAsync(), await unknownTag.Content.ReadAsStringAsync());
    }

    [Theory]
    [InlineData("4321")]
    [InlineData("abcdef")]
    [InlineData("4321000")]
    [InlineData("")]
    [InlineData(null)]
    public async Task A_code_that_is_not_six_digits_is_refused(string? code)
    {
        var response = await SignInAsync("Drew", code);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task A_missing_tag_is_refused()
    {
        var response = await SignInAsync(null, PartyApiFactory.TestCode);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Five_wrong_codes_lock_the_tag_even_against_the_right_code()
    {
        // Toni's tag is used by this test only, so locking it can't upset other tests.
        for (var attempt = 1; attempt <= 5; attempt++)
        {
            var wrong = await SignInAsync("Toni", WrongCode, factory.CreateClient());
            Assert.Equal(HttpStatusCode.Unauthorized, wrong.StatusCode);
        }

        var locked = await SignInAsync("toni", PartyApiFactory.TestCode, factory.CreateClient());

        Assert.Equal(HttpStatusCode.TooManyRequests, locked.StatusCode);
        Assert.InRange(locked.Headers.RetryAfter?.Delta ?? TimeSpan.Zero, TimeSpan.FromMinutes(14), TimeSpan.FromMinutes(15));
    }

    [Fact]
    public async Task Unknown_tags_are_locked_out_the_same_way()
    {
        for (var attempt = 1; attempt <= 5; attempt++)
        {
            await SignInAsync("Ghost Of Christmas", WrongCode, factory.CreateClient());
        }

        var sixth = await SignInAsync("ghost of christmas", WrongCode, factory.CreateClient());

        Assert.Equal(HttpStatusCode.TooManyRequests, sixth.StatusCode);
    }

    [Fact]
    public async Task Sign_in_is_limited_to_10_tries_a_minute_from_one_IP()
    {
        // Different made-up tags each time, so it's the IP limit that trips, not a tag lockout.
        for (var attempt = 1; attempt <= 10; attempt++)
        {
            var response = await SignInAsync($"guess {attempt}", "123456");
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        }

        var eleventh = await SignInAsync(PartyApiFactory.Mika, PartyApiFactory.TestCode);

        Assert.Equal(HttpStatusCode.TooManyRequests, eleventh.StatusCode);
        Assert.NotNull(eleventh.Headers.RetryAfter);

        // Another IP is unaffected.
        var otherCaller = await SignInAsync(PartyApiFactory.Mika, PartyApiFactory.TestCode, factory.CreateClient());
        Assert.Equal(HttpStatusCode.OK, otherCaller.StatusCode);
    }

    [Fact]
    public async Task The_sign_in_answer_never_includes_the_link_or_the_code()
    {
        var response = await SignInAsync(PartyApiFactory.Mika, PartyApiFactory.TestCode);
        var json = await response.Content.ReadAsStringAsync();

        Assert.DoesNotContain("mika-elf", json);
        Assert.DoesNotContain(PartyApiFactory.TestCode, json);
        Assert.DoesNotContain("codeHash", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("inviteToken", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("AQAAAA", json); // the start of every ASP.NET Core password hash
    }

    [Fact]
    public async Task Codes_are_stored_only_as_hashes()
    {
        await using var db = factory.CreateDbContext();

        var hashes = db.Participants.Select(person => person.CodeHash).ToList();

        Assert.Equal(13, hashes.Count); // the twelve friends and Nova
        Assert.All(hashes, hash =>
        {
            Assert.NotEqual(PartyApiFactory.TestCode, hash);
            Assert.True(new CodeHasher().Verify(hash, PartyApiFactory.TestCode));
        });
    }
}
