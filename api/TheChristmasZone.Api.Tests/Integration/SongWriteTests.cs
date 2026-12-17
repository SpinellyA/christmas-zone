using System.Net;
using System.Net.Http.Json;
using TheChristmasZone.Api.Features.Playlist;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>Song requests and hearts: one vote per person per song, and only the Host marks songs played.</summary>
[Collection(WritesCollection.Name)]
public sealed class SongWriteTests(PartyApiFactory factory)
{
    private static async Task<SongRequestResponse> RequestAsync(HttpClient client, string title)
    {
        var response = await client.PostAsJsonAsync("/api/songs", new { title, artist = "Traditional" });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<SongRequestResponse>(ApiJson.Options))!;
    }

    private static async Task<SongRequestResponse> ReadAsync(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<SongRequestResponse>(ApiJson.Options))!;

    [Fact]
    public async Task Asking_for_a_song_gives_it_your_heart_and_puts_it_in_the_queue()
    {
        var mika = await factory.CreateSignedInClientAsync();

        var song = await RequestAsync(mika, "Let It Snow");
        var queue = await mika.GetFromJsonAsync<List<SongRequestResponse>>("/api/songs", ApiJson.Options);

        Assert.Equal("mika", song.RequestedBySlug);
        Assert.Equal((1, true, true), (song.Hearts, song.IsHearted, song.IsMine));
        Assert.Contains(queue!, queued => queued.Id == song.Id);
        Assert.Equal("Deck the Halls", queue![0].Title); // still the most hearts
        Assert.True(queue[^1].IsPlayed); // played songs sink to the bottom
    }

    [Fact]
    public async Task An_anonymous_request_never_names_who_asked_even_to_the_Host()
    {
        var mika = await factory.CreateSignedInClientAsync();
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        var created = await ReadAsync(await mika.PostAsJsonAsync("/api/songs",
            new { title = "Guilty pleasure", artist = "Traditional", isAnonymous = true }));
        var asHost = (await andi.GetFromJsonAsync<List<SongRequestResponse>>("/api/songs", ApiJson.Options))!
            .Single(song => song.Id == created.Id);

        Assert.Equal((null, true), (created.RequestedBySlug, created.IsMine));
        Assert.Equal((null, 1, false, false), (asHost.RequestedBySlug, asHost.Hearts, asHost.IsHearted, asHost.IsMine));
    }

    [Fact]
    public async Task A_heart_counts_once_and_can_be_taken_back()
    {
        var mika = await factory.CreateSignedInClientAsync();
        var sky = await factory.CreateSignedInClientAsync("Sky");
        var song = await RequestAsync(mika, "Feliz Navidad");

        var voted = await ReadAsync(await sky.PutAsync($"/api/songs/{song.Id}/vote", null));
        var votedAgain = await ReadAsync(await sky.PutAsync($"/api/songs/{song.Id}/vote", null));
        var unvoted = await ReadAsync(await sky.DeleteAsync($"/api/songs/{song.Id}/vote"));

        Assert.Equal((2, true), (voted.Hearts, voted.IsHearted));
        Assert.Equal(2, votedAgain.Hearts);
        Assert.Equal((1, false), (unvoted.Hearts, unvoted.IsHearted));
    }

    [Fact]
    public async Task Only_the_Host_marks_a_song_played_and_then_its_hearts_are_final()
    {
        var mika = await factory.CreateSignedInClientAsync();
        var pia = await factory.CreateSignedInClientAsync("Pia"); // she was the DJ; there's no DJ any more
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        var song = await RequestAsync(mika, "Winter Wonderland");

        var byMika = await mika.PostAsync($"/api/songs/{song.Id}/played", null);
        var byPia = await pia.PostAsync($"/api/songs/{song.Id}/played", null);
        var byHost = await andi.PostAsync($"/api/songs/{song.Id}/played", null);
        var lateVote = await pia.PutAsync($"/api/songs/{song.Id}/vote", null);

        Assert.Equal(HttpStatusCode.Forbidden, byMika.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, byPia.StatusCode);
        Assert.Equal(HttpStatusCode.OK, byHost.StatusCode);
        Assert.True((await ReadAsync(byHost)).IsPlayed);
        Assert.Equal(HttpStatusCode.Conflict, lateVote.StatusCode);
        Assert.Contains(SongVoteRules.AlreadyPlayedMessage, await ApiErrors.MessagesAsync(lateVote));
    }

    [Fact]
    public async Task A_request_needs_a_title_and_an_artist_and_votes_need_a_real_song()
    {
        var mika = await factory.CreateSignedInClientAsync();

        var noArtist = await mika.PostAsJsonAsync("/api/songs", new { title = "Jingle Bell Rock", artist = "" });
        var noSong = await mika.PutAsync($"/api/songs/{Guid.NewGuid()}/vote", null);

        Assert.Equal(HttpStatusCode.BadRequest, noArtist.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, noSong.StatusCode);
    }
}
