using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Results;
using TheChristmasZone.Api.Features.Invites;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Playlist;
using TheChristmasZone.Api.Features.Potluck;
using TheChristmasZone.Api.Features.SecretSanta;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>
/// The live-update hub, end to end: a real SignalR client connects to the API, someone saves a change over HTTP,
/// and the right connections hear about it (and the wrong ones don't).
/// </summary>
[Collection(WritesCollection.Name)]
public sealed class LiveUpdateTests(PartyApiFactory factory)
{
    private async Task<HubListener> ListenAsFriendAsync(string tag = PartyApiFactory.Mika) =>
        await HubListener.ConnectAsync(factory.CreateHubConnection(await factory.SignInAsync(tag)));

    /// <summary>The TV, with its token in the query string the way a browser's WebSocket sends it.</summary>
    private async Task<HubListener> ListenAsTheTvAsync() =>
        await HubListener.ConnectAsync(
            factory.CreateHubConnection(await factory.CreateDisplayTokenAsync(), tokenInQueryString: true));

    private async Task<Guid> PostAnnouncementAsync(string title)
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        var response = await andi.PostAsJsonAsync("/api/admin/announcements",
            new { tag = "Breaking", title, body = "Live from the tests.", isPinned = false });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement.GetProperty("id").GetGuid();
    }

    private static bool IsAbout(HeardMessage message, Guid id) => message.PayloadJson!.Contains(id.ToString());

    [Fact]
    public async Task A_friend_hears_a_new_announcement_with_the_post_itself()
    {
        await using var mika = await ListenAsFriendAsync();

        var id = await PostAnnouncementAsync("Cake in five");
        var heard = await mika.WaitForAsync(PartyHubEvents.AnnouncementPosted, message => IsAbout(message, id));

        var post = JsonDocument.Parse(heard.PayloadJson!).RootElement;
        Assert.Equal("Cake in five", post.GetProperty("title").GetString());
        Assert.Equal("Breaking", post.GetProperty("tag").GetString()); // a name, as in the API's JSON
        Assert.Equal("andi", post.GetProperty("authorSlug").GetString());
    }

    [Fact]
    public async Task Nobody_signed_in_cannot_connect()
    {
        var anonymous = factory.CreateHubConnection(accessToken: null);

        var refused = await Assert.ThrowsAsync<HttpRequestException>(() => HubListener.ConnectAsync(anonymous));

        Assert.Equal(HttpStatusCode.Unauthorized, refused.StatusCode);
    }

    [Fact]
    public async Task The_TV_hears_results_and_news()
    {
        await using var tv = await ListenAsTheTvAsync();
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        var results = await andi.GetFromJsonAsync<GameResultsResponse>("/api/game-results", ApiJson.Options);
        var snowballToss = results!.Results.Single(result => result.GameSlug == "snowball-toss");

        // Record the same podium again: a real write that leaves the scores as they were.
        var recorded = await andi.PutAsJsonAsync("/api/admin/events/snowball-toss/results",
            new { placements = snowballToss.Placements });
        var id = await PostAnnouncementAsync("Scores are in");

        Assert.Equal(HttpStatusCode.OK, recorded.StatusCode);
        var result = await tv.WaitForAsync(PartyHubEvents.ResultRecorded);
        Assert.Equal("""{"gameSlug":"snowball-toss"}""", result.PayloadJson);
        await tv.WaitForAsync(PartyHubEvents.AnnouncementPosted, message => IsAbout(message, id));
    }

    [Fact]
    public async Task Potluck_and_song_changes_reach_friends_but_never_the_TV()
    {
        await using var tv = await ListenAsTheTvAsync();
        await using var sky = await ListenAsFriendAsync("Sky");
        var mika = await factory.CreateSignedInClientAsync();
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        var seat = (await mika.GetFromJsonAsync<List<PotluckSlotResponse>>("/api/potluck", ApiJson.Options))!
            .First(open => open.ClaimedBySlug is null);

        // Mika claims a seat and gives it back, asks for a song, hearts and un-hearts it... and the Host plays it.
        await mika.PostAsJsonAsync($"/api/potluck/seats/{seat.Id}/claim", new { waive = false });
        await mika.DeleteAsync($"/api/potluck/seats/{seat.Id}/claim");
        var songResponse = await mika.PostAsJsonAsync("/api/songs", new { title = "Jingle Bell Rock", artist = "Bobby Helms" });
        var song = (await songResponse.Content.ReadFromJsonAsync<SongRequestResponse>(ApiJson.Options))!;
        await andi.PutAsync($"/api/songs/{song.Id}/vote", null);
        await andi.DeleteAsync($"/api/songs/{song.Id}/vote");
        await andi.PostAsync($"/api/songs/{song.Id}/played", null);
        // Then something everyone hears: once the TV has it, it has had every message sent before it.
        var id = await PostAnnouncementAsync("Fence");
        await tv.WaitForAsync(PartyHubEvents.AnnouncementPosted, message => IsAbout(message, id));
        await sky.WaitForAsync(PartyHubEvents.AnnouncementPosted, message => IsAbout(message, id));

        Assert.Equal(2, sky.Heard.Count(message =>
            message.Event == PartyHubEvents.PotluckChanged && IsAbout(message, seat.Id)));
        Assert.Equal(4, sky.Heard.Count(message =>
            message.Event == PartyHubEvents.SongsChanged && IsAbout(message, song.Id)));
        // The tab changed twice too, with nothing in the message (never an amount).
        Assert.Equal(2, sky.Heard.Count(message => message.Event == PartyHubEvents.TabChanged));
        Assert.All(sky.Heard.Where(message => message.Event == PartyHubEvents.TabChanged), message => Assert.Null(message.PayloadJson));
        Assert.DoesNotContain(tv.Heard, message => message.Event
            is PartyHubEvents.PotluckChanged or PartyHubEvents.SongsChanged or PartyHubEvents.SecretSantaChanged
            or PartyHubEvents.TabChanged);
    }

    [Fact]
    public async Task Secret_Santa_changes_reach_friends_as_a_bare_signal_and_never_the_pairs()
    {
        await using var tv = await ListenAsTheTvAsync();
        await using var mika = await ListenAsFriendAsync();
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        var draw = await andi.PostAsync("/api/admin/secret-santa/draw", null);
        var state = await andi.PutAsJsonAsync("/api/admin/secret-santa/state", new { state = SecretSantaState.Drawn });
        var id = await PostAnnouncementAsync("Names are drawn");
        await tv.WaitForAsync(PartyHubEvents.AnnouncementPosted, message => IsAbout(message, id));
        await mika.WaitForAsync(PartyHubEvents.AnnouncementPosted, message => IsAbout(message, id));

        Assert.Equal(HttpStatusCode.OK, draw.StatusCode);
        Assert.Equal(HttpStatusCode.OK, state.StatusCode);
        // Heard at all only if it came with no payload (see HubListener).
        Assert.Equal(2, mika.Heard.Count(message => message.Event == PartyHubEvents.SecretSantaChanged));
        Assert.All(mika.Heard.Where(message => message.Event == PartyHubEvents.SecretSantaChanged),
            message => Assert.Null(message.PayloadJson));
        Assert.DoesNotContain(mika.Heard, message =>
            message.PayloadJson is { } json && (json.Contains("receiver") || json.Contains("giver")));
        Assert.DoesNotContain(tv.Heard, message => message.Event == PartyHubEvents.SecretSantaChanged);
    }

    [Fact]
    public async Task Everyone_hears_when_the_guest_list_changes_but_never_a_code()
    {
        await using var tv = await ListenAsTheTvAsync();
        await using var mika = await ListenAsFriendAsync();
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        // Invited, renamed, joined, then a second invite made and taken back: five changes, each heard by everyone.
        var created = await InviteForms.CreateAsync(andi, "Holly", "Holly Jolly");
        var invite = (await created.Content.ReadFromJsonAsync<NewInviteResponse>(ApiJson.Options))!;
        await andi.PutAsync("/api/admin/invites/holly", InviteForms.Of("Holly J", "Holly Jolly"));
        var token = invite.LinkPath["/invite/".Length..];
        var joined = await factory.CreateClient().PostAsJsonAsync($"/api/invites/{token}/join", new { code = invite.Code });
        await InviteForms.CreateAsync(andi, "Ivy", "Ivy Green");
        await andi.DeleteAsync("/api/admin/invites/ivy");
        var id = await PostAnnouncementAsync("Guest list fence");
        await tv.WaitForAsync(PartyHubEvents.AnnouncementPosted, message => IsAbout(message, id));
        await mika.WaitForAsync(PartyHubEvents.AnnouncementPosted, message => IsAbout(message, id));

        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        Assert.Equal(HttpStatusCode.OK, joined.StatusCode);
        foreach (var listener in new[] { tv, mika })
        {
            var guestChanges = listener.Heard.Where(message => message.Event == PartyHubEvents.GuestsChanged).ToList();
            Assert.Equal(
                ["""{"slug":"holly"}""", """{"slug":"holly"}""", """{"slug":"holly"}""", """{"slug":"ivy"}""", """{"slug":"ivy"}"""],
                guestChanges.Select(message => message.PayloadJson));
            Assert.DoesNotContain(guestChanges, message => message.PayloadJson!.Contains(invite.Code));
        }

        // Holly has joined, so the API won't take her back; the other tests expect the usual guest list.
        await using var db = factory.CreateDbContext();
        await db.Participants.Where(person => person.Slug == "holly").ExecuteDeleteAsync();
    }
}