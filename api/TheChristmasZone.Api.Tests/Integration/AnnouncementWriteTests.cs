using System.Net;
using System.Net.Http.Json;
using TheChristmasZone.Api.Features.Announcements;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>The Host posts news; it lands in everyone's feed with the Host as author and the server's time.</summary>
[Collection(WritesCollection.Name)]
public sealed class AnnouncementWriteTests(PartyApiFactory factory)
{
    [Fact]
    public async Task The_Host_posts_an_announcement_and_friends_see_it_in_the_feed()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        var mika = await factory.CreateSignedInClientAsync();

        var response = await andi.PostAsJsonAsync("/api/admin/announcements", new
        {
            tag = "Food",
            title = "  Pizza is here  ",
            body = "Kitchen counter. Go.",
            isPinned = false
        });
        var posted = await response.Content.ReadFromJsonAsync<AnnouncementResponse>(ApiJson.Options);
        var feed = await mika.GetFromJsonAsync<List<AnnouncementResponse>>("/api/announcements", ApiJson.Options);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal("Pizza is here", posted!.Title);
        Assert.Equal("andi", posted.AuthorSlug);
        Assert.Equal(AnnouncementTag.Food, posted.Tag);
        Assert.InRange(posted.PostedAt, DateTimeOffset.UtcNow.AddMinutes(-1), DateTimeOffset.UtcNow.AddMinutes(1));
        Assert.Contains(feed!, announcement => announcement.Id == posted.Id);
    }

    [Fact]
    public async Task A_pinned_post_goes_to_the_top()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        var response = await andi.PostAsJsonAsync("/api/admin/announcements", new
        {
            tag = "Breaking",
            title = "Doors open early",
            body = "Come at 6:30.",
            isPinned = true
        });
        var posted = await response.Content.ReadFromJsonAsync<AnnouncementResponse>(ApiJson.Options);
        var feed = await andi.GetFromJsonAsync<List<AnnouncementResponse>>("/api/announcements", ApiJson.Options);

        Assert.Equal(posted!.Id, feed![0].Id);
    }

    [Fact]
    public async Task An_empty_title_or_an_unknown_tag_is_a_validation_error()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        var noTitle = await andi.PostAsJsonAsync("/api/admin/announcements",
            new { tag = "Info", title = "  ", body = "Something", isPinned = false });
        var badTag = await andi.PostAsJsonAsync("/api/admin/announcements",
            new { tag = "Gossip", title = "Hi", body = "Something", isPinned = false });

        Assert.Equal(HttpStatusCode.BadRequest, noTitle.StatusCode);
        Assert.Contains("Add a title and a message first.", await ApiErrors.MessagesAsync(noTitle));
        Assert.Equal(HttpStatusCode.BadRequest, badTag.StatusCode);
    }
}
