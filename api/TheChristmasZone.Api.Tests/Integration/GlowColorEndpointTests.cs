using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Invites;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.SignIn;
using TheChristmasZone.Api.Tests.Infrastructure;
using TheChristmasZone.Api.Tests.TestData;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>
/// Everyone glows their own colour: a friend sets theirs (<c>PUT /api/my/profile/color</c>), the Host sets anyone's
/// through the invite form, and new invites get a palette colour. Each test puts back what it changed.
/// </summary>
[Collection(WritesCollection.Name)]
public sealed class GlowColorEndpointTests(PartyApiFactory factory) : IAsyncLifetime
{
    private const string Route = "/api/my/profile/color";

    private readonly List<string> _invitedSlugs = [];

    public Task InitializeAsync() => Task.CompletedTask;

    /// <summary>Puts every test friend's colour back, and removes anyone these tests invited.</summary>
    public async Task DisposeAsync()
    {
        await using var db = factory.CreateDbContext();
        await db.Participants.Where(person => _invitedSlugs.Contains(person.Slug)).ExecuteDeleteAsync();
        foreach (var friend in (TestFriend[])[TestFriends.Andi, .. TestFriends.Guests, TestFriends.Nova])
        {
            var color = TestFriends.ColorOf(friend);
            await db.Participants
                .Where(person => person.Slug == friend.Slug)
                .ExecuteUpdateAsync(set => set.SetProperty(person => person.Color, color));
        }
    }

    private async Task<string> ColorOfAsync(string slug) =>
        (await factory.CreateClient().GetFromJsonAsync<ParticipantResponse>($"/api/participants/{slug}", ApiJson.Options))!.Color;

    private async Task<HttpResponseMessage> SetColorAsMikaAsync(object body) =>
        await (await factory.CreateSignedInClientAsync()).PutAsJsonAsync(Route, body);

    [Fact]
    public async Task A_friend_sets_their_own_colour_and_the_guest_list_shows_it()
    {
        var response = await SetColorAsMikaAsync(new { color = "#4C9BFF" });
        var saved = await response.Content.ReadFromJsonAsync<MyColorResponse>(ApiJson.Options);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(new MyColorResponse("#4c9bff", WasBrightened: false), saved);
        Assert.Equal("#4c9bff", await ColorOfAsync("mika"));
    }

    [Fact]
    public async Task A_colour_too_dark_to_glow_is_brightened_saved_and_flagged()
    {
        var response = await SetColorAsMikaAsync(new { color = "#000080" });
        var saved = (await response.Content.ReadFromJsonAsync<MyColorResponse>(ApiJson.Options))!;

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(saved.WasBrightened);
        Assert.Equal(GlowColor.Normalize("#000080").Color, saved.Color);
        Assert.True(GlowColor.ContrastOnBlack(saved.Color) >= GlowColor.MinContrastOnBlack);
        Assert.Equal(saved.Color, await ColorOfAsync("mika"));
    }

    [Theory]
    [InlineData("blue")]
    [InlineData("#fff")]
    [InlineData("#12345g")]
    [InlineData("4c9bff")]
    [InlineData("rgb(0, 0, 255)")]
    [InlineData("")]
    [InlineData(null)]
    public async Task Anything_but_six_hex_digits_is_a_validation_error(string? color)
    {
        var before = await ColorOfAsync("mika");

        var response = await SetColorAsMikaAsync(new { color });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains(GlowColor.WrongShape, await ApiErrors.MessagesAsync(response));
        Assert.Equal(before, await ColorOfAsync("mika"));
    }

    [Fact]
    public async Task It_only_ever_changes_the_caller_even_if_the_body_names_someone_else()
    {
        var beaBefore = await ColorOfAsync("bea");

        var response = await SetColorAsMikaAsync(new { color = "#2de3b5", slug = "bea" });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("#2de3b5", await ColorOfAsync("mika"));
        Assert.Equal(beaBefore, await ColorOfAsync("bea"));
    }

    [Fact]
    public async Task Nobody_signed_in_gets_401_and_the_TV_gets_403()
    {
        var anonymous = await factory.CreateClient().PutAsJsonAsync(Route, new { color = "#ff4d5e" });
        var tv = await (await factory.CreateDisplayClientAsync()).PutAsJsonAsync(Route, new { color = "#ff4d5e" });

        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, tv.StatusCode);
    }

    [Fact]
    public async Task Changing_a_colour_tells_everyone_the_guest_list_changed()
    {
        await using var bea = await HubListener.ConnectAsync(factory.CreateHubConnection(await factory.SignInAsync("Bea")));

        await SetColorAsMikaAsync(new { color = "#ff52c8" });
        var heard = await bea.WaitForAsync(PartyHubEvents.GuestsChanged, message => message.PayloadJson!.Contains("mika"));

        Assert.Equal("""{"slug":"mika"}""", heard.PayloadJson);
    }

    [Fact]
    public async Task A_session_viewer_carries_their_colour()
    {
        var response = await factory.CreateClient().PostAsJsonAsync("/api/session", new CreateSessionRequest("Mika", PartyApiFactory.TestCode));
        var session = (await response.Content.ReadFromJsonAsync<SessionResponse>(ApiJson.Options))!;

        Assert.Equal(TestFriends.ColorOf(TestFriends.Guests.Single(guest => guest.Slug == "mika")), session.Viewer.Color);
    }

    [Fact]
    public async Task A_new_invite_without_a_colour_gets_the_next_palette_colour()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        await using var db = factory.CreateDbContext();
        var expected = GlowPalette.DefaultFor("glowy", await db.Participants.Select(person => person.Color).ToListAsync());

        var response = await InviteForms.CreateAsync(andi, "Glowy", "Glowy Glow");
        var invite = (await response.Content.ReadFromJsonAsync<NewInviteResponse>(ApiJson.Options))!;
        _invitedSlugs.Add(invite.Participant.Slug);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal(expected, invite.Participant.Color);
        Assert.Contains(expected, GlowPalette.Colors);
    }

    [Fact]
    public async Task The_Host_can_pick_a_colour_when_inviting_and_a_dark_one_is_brightened()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        var response = await InviteForms.CreateAsync(andi, "Shady", "Shady Shade", color: "#101010");
        var invite = (await response.Content.ReadFromJsonAsync<NewInviteResponse>(ApiJson.Options))!;
        _invitedSlugs.Add(invite.Participant.Slug);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal("#5a5a5a", invite.Participant.Color);
    }

    [Fact]
    public async Task The_Host_changes_anyones_colour_on_edit_and_leaving_it_out_keeps_it()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        var recoloured = await andi.PutAsync("/api/admin/invites/bea", InviteForms.Of("Bea", "Beta Bea", color: "#B7A6FF"));
        var summary = (await recoloured.Content.ReadFromJsonAsync<InviteSummaryResponse>(ApiJson.Options))!;
        var renamedOnly = await andi.PutAsync("/api/admin/invites/bea", InviteForms.Of("Bea", "Beta Bea"));
        var badColour = await andi.PutAsync("/api/admin/invites/bea", InviteForms.Of("Bea", "Beta Bea", color: "purple"));

        Assert.Equal(HttpStatusCode.OK, recoloured.StatusCode);
        Assert.Equal("#b7a6ff", summary.Color);
        Assert.Equal(HttpStatusCode.OK, renamedOnly.StatusCode);
        Assert.Equal("#b7a6ff", await ColorOfAsync("bea"));
        Assert.Equal(HttpStatusCode.BadRequest, badColour.StatusCode);
        Assert.Contains(GlowColor.WrongShape, await ApiErrors.MessagesAsync(badColour));
    }

    [Fact]
    public async Task A_friend_cannot_recolour_someone_else_through_the_Admin_edit()
    {
        var mika = await factory.CreateSignedInClientAsync();

        var response = await mika.PutAsync("/api/admin/invites/bea", InviteForms.Of("Bea", "Beta Bea", color: "#ff4d5e"));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal(TestFriends.ColorOf(TestFriends.Guests[0]), await ColorOfAsync("bea"));
    }
}
