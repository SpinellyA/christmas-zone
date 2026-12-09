using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.SecretSanta;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>Your own wishlist: add, edit, remove, until the lock date. Nobody else's, except your match's to read.</summary>
[Collection(WritesCollection.Name)]
public sealed class WishlistWriteTests(PartyApiFactory factory) : IAsyncLifetime
{
    private HttpClient _mika = null!;

    public async Task InitializeAsync() => _mika = await factory.CreateSignedInClientAsync();

    public Task DisposeAsync() => Task.CompletedTask;

    private Task<List<WishlistItemResponse>?> WishlistOfAsync(string slug) =>
        _mika.GetFromJsonAsync<List<WishlistItemResponse>>($"/api/wishlists/{slug}", ApiJson.Options);

    /// <summary>The test party's names are drawn (so wishlists are locked); this runs a test as if they weren't yet.</summary>
    private async Task BeforeTheDrawAsync(Func<Task> test)
    {
        var before = await factory.ChangePartyAsync(party => party.SecretSantaState = SecretSantaState.NotDrawn);
        try
        {
            await test();
        }
        finally
        {
            await factory.RestorePartyAsync(before);
        }
    }

    [Fact]
    public Task Mika_adds_edits_and_removes_a_wish_on_her_own_list() => BeforeTheDrawAsync(async () =>
    {
        var added = await _mika.PostAsJsonAsync("/api/my/wishlist",
            new { title = " Snow globe ", note = "  ", priceHint = "~₱250" });
        var wish = await added.Content.ReadFromJsonAsync<WishlistItemResponse>(ApiJson.Options);

        Assert.Equal(HttpStatusCode.Created, added.StatusCode);
        Assert.Equal(new WishlistItemResponse(wish!.Id, "Snow globe", null, "~₱250"), wish);
        Assert.Contains(wish, (await WishlistOfAsync("mika"))!);

        var edited = await _mika.PutAsJsonAsync($"/api/my/wishlist/{wish.Id}",
            new { title = "Big snow globe", note = "With a tiny house", priceHint = (string?)null });

        Assert.Equal(HttpStatusCode.OK, edited.StatusCode);
        Assert.Contains(new WishlistItemResponse(wish.Id, "Big snow globe", "With a tiny house", null),
            (await WishlistOfAsync("mika"))!);

        var removed = await _mika.DeleteAsync($"/api/my/wishlist/{wish.Id}");

        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
        Assert.DoesNotContain((await WishlistOfAsync("mika"))!, item => item.Id == wish.Id);
    });

    [Fact]
    public Task Mika_cannot_edit_or_remove_someone_elses_wish() => BeforeTheDrawAsync(async () =>
    {
        Guid skysWish;
        await using (var db = factory.CreateDbContext())
        {
            skysWish = await db.WishlistItems.Where(item => item.Participant.Slug == "sky").Select(item => item.Id).FirstAsync();
        }

        var edit = await _mika.PutAsJsonAsync($"/api/my/wishlist/{skysWish}", new { title = "Coal" });
        var remove = await _mika.DeleteAsync($"/api/my/wishlist/{skysWish}");

        Assert.Equal(HttpStatusCode.NotFound, edit.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, remove.StatusCode);
        await using var check = factory.CreateDbContext();
        Assert.NotEqual("Coal", (await check.WishlistItems.SingleAsync(item => item.Id == skysWish)).Title);
    });

    [Fact]
    public async Task Mika_reads_her_matchs_wishlist_but_nobody_elses()
    {
        var match = await _mika.GetFromJsonAsync<MatchResponse>("/api/secret-santa/match", ApiJson.Options);
        var someoneElse = new[] { "dex", "bea" }.First(slug => slug != match!.ReceiverSlug);

        var matchList = await _mika.GetAsync($"/api/wishlists/{match!.ReceiverSlug}");
        var otherList = await _mika.GetAsync($"/api/wishlists/{someoneElse}");

        Assert.Equal(HttpStatusCode.OK, matchList.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, otherList.StatusCode);
    }

    [Fact]
    public async Task Once_the_names_are_drawn_the_wishlist_refuses_changes()
    {
        // The test party's names are drawn.
        var response = await _mika.PostAsJsonAsync("/api/my/wishlist", new { title = "Too late" });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Contains(WishlistLock.LockedMessage, await ApiErrors.MessagesAsync(response));
        Assert.DoesNotContain((await WishlistOfAsync("mika"))!, item => item.Title == "Too late");
    }

    [Fact]
    public async Task A_wish_needs_a_title_of_sensible_length()
    {
        var blank = await _mika.PostAsJsonAsync("/api/my/wishlist", new { title = "   " });
        var tooLong = await _mika.PostAsJsonAsync("/api/my/wishlist", new { title = new string('x', 81) });

        Assert.Equal(HttpStatusCode.BadRequest, blank.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, tooLong.StatusCode);
    }
}
