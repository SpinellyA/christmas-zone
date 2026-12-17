using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Activities;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>The activity pool: any friend adds and hearts ideas; only its author or the Host removes one.</summary>
[Collection(WritesCollection.Name)]
public sealed class ActivityIdeaTests(PartyApiFactory factory) : IAsyncLifetime
{
    private const string Ideas = "/api/activity-ideas";
    private HttpClient _mika = null!;
    private HttpClient _sky = null!;

    public async Task InitializeAsync()
    {
        _mika = await factory.CreateSignedInClientAsync(PartyApiFactory.Mika);
        _sky = await factory.CreateSignedInClientAsync("Sky");
    }

    public async Task DisposeAsync()
    {
        await using var db = factory.CreateDbContext();
        await db.ActivityIdeas.ExecuteDeleteAsync();
    }

    private static async Task<ActivityIdeaResponse> ReadAsync(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<ActivityIdeaResponse>(ApiJson.Options))!;

    private static async Task<ActivityIdeaResponse> SuggestAsync(HttpClient client, string title)
    {
        var response = await client.PostAsJsonAsync(Ideas, new { title, kind = "Game", details = " Bring cards. " });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await ReadAsync(response);
    }

    private static async Task<List<ActivityIdeaResponse>> PoolAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<List<ActivityIdeaResponse>>(Ideas, ApiJson.Options))!;

    [Fact]
    public async Task A_new_idea_has_its_authors_heart_and_everyone_sees_it()
    {
        var idea = await SuggestAsync(_mika, "  Werewolf ");

        Assert.Equal(("Werewolf", ActivityKind.Game, "Bring cards.", "mika"),
            (idea.Title, idea.Kind, idea.Details, idea.SuggestedBySlug));
        Assert.Equal((1, true, true), (idea.Hearts, idea.IsHearted, idea.IsMine));
        Assert.Contains(await PoolAsync(_sky), seen => seen.Id == idea.Id);
    }

    [Fact]
    public async Task Hearts_count_once_lift_an_idea_to_the_top_and_can_be_taken_back()
    {
        var first = await SuggestAsync(_mika, "Werewolf");
        var second = await SuggestAsync(_mika, "Karaoke");

        await _sky.PutAsync($"{Ideas}/{second.Id}/vote", null);
        var hearted = await ReadAsync(await _sky.PutAsync($"{Ideas}/{second.Id}/vote", null));
        var order = (await PoolAsync(_mika)).Select(idea => idea.Id).ToList();
        var takenBack = await ReadAsync(await _sky.DeleteAsync($"{Ideas}/{second.Id}/vote"));

        Assert.Equal((2, true, false), (hearted.Hearts, hearted.IsHearted, hearted.IsMine));
        Assert.Equal([second.Id, first.Id], order);
        Assert.Equal((1, false), (takenBack.Hearts, takenBack.IsHearted));
    }

    [Fact]
    public async Task Only_the_author_or_the_Host_removes_an_idea()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        var first = await SuggestAsync(_mika, "Werewolf");
        var second = await SuggestAsync(_mika, "Karaoke");
        await _sky.PutAsync($"{Ideas}/{first.Id}/vote", null);

        Assert.Equal(HttpStatusCode.Forbidden, (await _sky.DeleteAsync($"{Ideas}/{first.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await _mika.DeleteAsync($"{Ideas}/{first.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await andi.DeleteAsync($"{Ideas}/{second.Id}")).StatusCode);
        Assert.Empty(await PoolAsync(_mika));
    }

    [Fact]
    public async Task An_anonymous_idea_never_names_its_author_to_anyone_but_they_can_still_remove_it()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        var created = await _mika.PostAsJsonAsync(Ideas, new { title = "Truth serum", kind = "Other", isAnonymous = true });
        var mine = await ReadAsync(created);

        Assert.True(mine.IsMine);
        foreach (var friend in new[] { _sky, andi }) // not even the Host
        {
            var json = await friend.GetStringAsync(Ideas);
            Assert.Contains("Truth serum", json);
            Assert.DoesNotContain("mika", json, StringComparison.OrdinalIgnoreCase);
            Assert.False((await PoolAsync(friend)).Single().IsMine);
        }

        Assert.Equal(HttpStatusCode.NoContent, (await _mika.DeleteAsync($"{Ideas}/{mine.Id}")).StatusCode);
    }

    [Theory]
    [InlineData(" ", "Game", "")]
    [InlineData("Werewolf", "Nap", "")]
    public async Task A_nameless_idea_or_an_unknown_kind_is_refused(string title, string kind, string details)
    {
        var response = await _mika.PostAsJsonAsync(Ideas, new { title, kind, details });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Too_long_is_refused_and_a_missing_idea_is_a_404()
    {
        var tooLong = await _mika.PostAsJsonAsync(Ideas,
            new { title = new string('a', 81), kind = "Other", details = new string('a', 301) });

        Assert.Equal(2, (await ApiErrors.MessagesAsync(tooLong)).Count());
        Assert.Equal(HttpStatusCode.NotFound, (await _mika.PutAsync($"{Ideas}/{Guid.NewGuid()}/vote", null)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _mika.DeleteAsync($"{Ideas}/{Guid.NewGuid()}/vote")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _mika.DeleteAsync($"{Ideas}/{Guid.NewGuid()}")).StatusCode);
    }
}
