using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FastEndpoints.Security;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Invites;
using TheChristmasZone.Api.Features.SignIn;
using TheChristmasZone.Api.Shared.Security;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>
/// Resetting a friend's code ends their sessions everywhere: the old token gets 401 and their live updates
/// disconnect. Everyone else, and the TV, stay signed in. A new link alone doesn't sign anyone out.
/// </summary>
[Collection(WritesCollection.Name)]
public sealed class SessionEndingTests(PartyApiFactory factory)
{
    private const string Toni = "Toni";
    private const string Bea = "Bea";

    private async Task<HttpStatusCode> StatusOfAsync(string accessToken) =>
        (await factory.CreateClientWithToken(accessToken).GetAsync("/api/potluck")).StatusCode;

    /// <summary>Puts a friend's code back to the test code (directly in the database), after a test reset it.</summary>
    private async Task RestoreTestCodeAsync(string slug)
    {
        await using var db = factory.CreateDbContext();
        var hash = new CodeHasher().Hash(PartyApiFactory.TestCode);
        await db.Participants.Where(person => person.Slug == slug)
            .ExecuteUpdateAsync(person => person.SetProperty(p => p.CodeHash, hash));
    }

    [Fact]
    public async Task After_a_code_reset_the_old_code_and_token_are_refused_and_live_updates_disconnect()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        var toniBefore = await factory.SignInAsync(Toni);
        var mika = await factory.SignInAsync();
        var tv = await factory.CreateDisplayTokenAsync();
        await using var toniLive = await HubListener.ConnectAsync(factory.CreateHubConnection(toniBefore));
        Assert.Equal(HttpStatusCode.OK, await StatusOfAsync(toniBefore));
        try
        {
            var reset = await andi.PostAsync("/api/admin/invites/toni/code", null);
            var newCode = (await reset.Content.ReadFromJsonAsync<NewCodeResponse>(ApiJson.Options))!;

            Assert.Equal(HttpStatusCode.OK, reset.StatusCode);
            Assert.Equal("toni", newCode.Slug);
            Assert.Matches("^[0-9]{6}$", newCode.Code);
            Assert.Equal(HttpStatusCode.Unauthorized, await StatusOfAsync(toniBefore));
            await toniLive.WaitUntilClosedAsync();
            var reconnect = await Assert.ThrowsAsync<HttpRequestException>(() =>
                HubListener.ConnectAsync(factory.CreateHubConnection(toniBefore)));
            Assert.Equal(HttpStatusCode.Unauthorized, reconnect.StatusCode);

            // The old code no longer works (unless the new random one happens to be the same: 1 in a million).
            if (newCode.Code != PartyApiFactory.TestCode)
            {
                var oldCode = await factory.CreateClient().PostAsJsonAsync("/api/session",
                    new CreateSessionRequest(Toni, PartyApiFactory.TestCode));
                Assert.Equal(HttpStatusCode.Unauthorized, oldCode.StatusCode);
            }

            // Signing in with the new code works, and nobody else was signed out.
            Assert.Equal(HttpStatusCode.OK, await StatusOfAsync(await factory.SignInAsync(Toni, newCode.Code)));
            Assert.Equal(HttpStatusCode.OK, await StatusOfAsync(mika));
            Assert.Equal(HttpStatusCode.OK,
                (await factory.CreateClientWithToken(tv).GetAsync("/api/leaderboard")).StatusCode);
        }
        finally
        {
            await RestoreTestCodeAsync("toni");
        }
    }

    [Fact]
    public async Task A_new_link_kills_the_old_link_but_keeps_the_session()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        var beaBefore = await factory.SignInAsync(Bea);
        try
        {
            var reissue = await andi.PostAsync("/api/admin/invites/bea/link", null);
            var link = (await reissue.Content.ReadFromJsonAsync<NewLinkResponse>(ApiJson.Options))!;
            var anyone = factory.CreateClient();

            Assert.Equal(HttpStatusCode.OK, reissue.StatusCode);
            Assert.Matches("^/invite/[a-z2-9]{16}$", link.LinkPath);
            Assert.Equal(HttpStatusCode.NotFound, (await anyone.GetAsync("/api/invites/bea-glow")).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await anyone.GetAsync($"/api/invites/{link.LinkPath["/invite/".Length..]}")).StatusCode);
            Assert.Equal(HttpStatusCode.OK, await StatusOfAsync(beaBefore));
        }
        finally
        {
            await using var db = factory.CreateDbContext();
            await db.Participants.Where(person => person.Slug == "bea")
                .ExecuteUpdateAsync(person => person.SetProperty(p => p.InviteToken, "bea-glow"));
        }
    }

    [Fact]
    public async Task A_token_without_a_session_version_is_refused()
    {
        // Correctly signed, but without "sv": e.g. a token from before session versions existed.
        var versionless = JwtBearer.CreateToken(options =>
        {
            options.SigningKey = PartyApiFactory.TestSigningKey;
            options.Issuer = AuthSettings.Issuer;
            options.Audience = AuthSettings.Audience;
            options.ExpireAt = DateTime.UtcNow.AddDays(1);
            options.User.Claims.Add((PartyClaims.Slug, "mika"));
        });
        var client = factory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", versionless);

        var response = await client.GetAsync("/api/potluck");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
