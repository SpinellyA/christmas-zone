using System.Net.Http.Json;
using TheChristmasZone.Api.Features.Announcements;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

[Collection(ApiCollection.Name)]
public sealed class AnnouncementEndpointsTests(PartyApiFactory factory) : IAsyncLifetime
{
    /// <summary>These routes are for signed-in friends, so every test reads them as Mika.</summary>
    private HttpClient _client = null!;

    public async Task InitializeAsync() => _client = await factory.CreateSignedInClientAsync();

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task The_feed_shows_pinned_posts_first_then_newest_first()
    {
        var feed = await _client.GetFromJsonAsync<List<AnnouncementResponse>>("/api/announcements", ApiJson.Options);

        Assert.NotNull(feed);
        Assert.Equal(6, feed.Count);
        Assert.True(feed[0].IsPinned);
        Assert.Equal("Save the date: Dec 26", feed[0].Title);
        Assert.Equal("andi", feed[0].AuthorSlug);

        var unpinned = feed.Skip(1).ToList();
        Assert.Equal(unpinned.OrderByDescending(a => a.PostedAt).Select(a => a.Id), unpinned.Select(a => a.Id));
        Assert.Equal(AnnouncementTag.Breaking, unpinned[0].Tag);
    }
}
