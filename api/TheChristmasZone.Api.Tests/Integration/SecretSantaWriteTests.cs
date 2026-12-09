using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.SecretSanta;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>
/// The Host runs the draw and moves it along; each friend sees only their own match, and the whole ring only
/// after the reveal. Every test leaves the draw in the Drawn state, as the seed has it.
/// </summary>
[Collection(WritesCollection.Name)]
public sealed class SecretSantaWriteTests(PartyApiFactory factory) : IAsyncLifetime
{
    private HttpClient _andi = null!;
    private HttpClient _mika = null!;

    public async Task InitializeAsync()
    {
        _andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        _mika = await factory.CreateSignedInClientAsync();
    }

    public Task DisposeAsync() => Task.CompletedTask;

    private Task<HttpResponseMessage> SetStateAsync(string state) =>
        _andi.PutAsJsonAsync("/api/admin/secret-santa/state", new { state });

    private async Task<List<GiftPair>> StoredDrawAsync()
    {
        await using var db = factory.CreateDbContext();
        return await db.SantaPairings
            .Select(pairing => new GiftPair(pairing.Giver.Slug, pairing.Receiver.Slug))
            .ToListAsync();
    }

    private async Task<List<string>> JoinedSlugsAsync()
    {
        await using var db = factory.CreateDbContext();
        return await db.Participants
            .Where(person => person.Status == ParticipantStatus.Joined)
            .Select(person => person.Slug)
            .ToListAsync();
    }

    [Fact]
    public async Task Running_the_draw_makes_one_fair_ring_through_the_joined_friends_and_each_sees_only_their_match()
    {
        var response = await _andi.PostAsync("/api/admin/secret-santa/draw", null);
        var answer = await response.Content.ReadFromJsonAsync<SecretSantaStateResponse>(ApiJson.Options);
        var draw = await StoredDrawAsync();
        var joined = await JoinedSlugsAsync();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(SecretSantaState.Drawn, answer!.State);
        Assert.True(SecretSantaPairingRules.IsValidDraw(draw, joined));
        Assert.DoesNotContain(draw, pair => pair.GiverSlug == "nova" || pair.ReceiverSlug == "nova"); // invited only
        Assert.Single(SecretSantaPairingRules.GiftLoops(draw));

        var match = await _mika.GetFromJsonAsync<MatchResponse>("/api/secret-santa/match", ApiJson.Options);
        Assert.Equal(draw.Single(pair => pair.GiverSlug == "mika").ReceiverSlug, match!.ReceiverSlug);
        Assert.Equal(HttpStatusCode.NotFound, (await _mika.GetAsync("/api/secret-santa/ring")).StatusCode);
    }

    [Fact]
    public async Task The_draw_answer_tells_the_Host_nothing_about_who_has_whom()
    {
        var response = await _andi.PostAsync("/api/admin/secret-santa/draw", null);
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());

        Assert.Equal(["state", "drawAt", "drawBlockedReason", "wishlistsLocked"],
            json.RootElement.EnumerateObject().Select(property => property.Name));
        Assert.Equal("Drawn", json.RootElement.GetProperty("state").GetString());
        Assert.True(json.RootElement.GetProperty("wishlistsLocked").GetBoolean());
    }

    [Fact]
    public async Task Drawing_now_locks_the_wishlists_and_setting_it_back_unlocks_them()
    {
        try
        {
            await SetStateAsync("NotDrawn");
            var openState = await _mika.GetFromJsonAsync<SecretSantaStateResponse>("/api/secret-santa/state", ApiJson.Options);
            var openWish = await _mika.PostAsJsonAsync("/api/my/wishlist", new { title = "Before the draw" });

            await _andi.PostAsync("/api/admin/secret-santa/draw", null);
            var lockedWish = await _mika.PostAsJsonAsync("/api/my/wishlist", new { title = "After the draw" });

            Assert.False(openState!.WishlistsLocked);
            Assert.Equal(HttpStatusCode.Created, openWish.StatusCode);
            Assert.Equal(HttpStatusCode.Conflict, lockedWish.StatusCode);
        }
        finally
        {
            await SetStateAsync("Drawn");
            await using var db = factory.CreateDbContext();
            await db.WishlistItems.Where(item => item.Title == "Before the draw").ExecuteDeleteAsync();
        }
    }

    [Fact]
    public async Task The_Host_sets_the_draw_date_and_everyone_sees_it()
    {
        var before = await factory.ChangePartyAsync(_ => { });
        try
        {
            var drawAt = new DateTimeOffset(2026, 12, 20, 12, 0, 0, TimeSpan.Zero);

            var response = await _andi.PutAsJsonAsync("/api/admin/secret-santa/draw-date", new { drawAt });
            var state = await _mika.GetFromJsonAsync<SecretSantaStateResponse>("/api/secret-santa/state", ApiJson.Options);
            var party = await factory.CreateClient().GetFromJsonAsync<JsonElement>("/api/party", ApiJson.Options);

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.Equal(drawAt, state!.DrawAt);
            Assert.Null(state.DrawBlockedReason);
            Assert.Equal(drawAt, party.GetProperty("secretSantaDrawOn").GetDateTimeOffset());
            Assert.Equal(drawAt, party.GetProperty("wishlistLocksOn").GetDateTimeOffset());
        }
        finally
        {
            await factory.RestorePartyAsync(before);
        }
    }

    [Fact]
    public async Task A_draw_date_after_the_party_starts_is_refused()
    {
        var response = await _andi.PutAsJsonAsync("/api/admin/secret-santa/draw-date",
            new { drawAt = new DateTimeOffset(2026, 12, 27, 0, 0, 0, TimeSpan.Zero) });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains(SetDrawDateEndpoint.AfterPartyStart, await ApiErrors.MessagesAsync(response));
    }

    [Fact]
    public async Task Revealing_shows_everyone_the_whole_ring_and_stops_new_draws()
    {
        try
        {
            Assert.Equal(HttpStatusCode.OK, (await SetStateAsync("Revealed")).StatusCode);

            var ring = await _mika.GetFromJsonAsync<List<GiftPair>>("/api/secret-santa/ring", ApiJson.Options);
            var redraw = await _andi.PostAsync("/api/admin/secret-santa/draw", null);

            Assert.Equal((await JoinedSlugsAsync()).Count, ring!.Count);
            Assert.Equal(HttpStatusCode.Conflict, redraw.StatusCode);
        }
        finally
        {
            await SetStateAsync("Drawn");
        }
    }

    [Fact]
    public async Task Before_the_draw_nobody_has_a_match()
    {
        try
        {
            await SetStateAsync("NotDrawn");

            var state = await _mika.GetFromJsonAsync<SecretSantaStateResponse>("/api/secret-santa/state", ApiJson.Options);
            var match = await _mika.GetAsync("/api/secret-santa/match");

            Assert.Equal(SecretSantaState.NotDrawn, state!.State);
            Assert.Equal(HttpStatusCode.NotFound, match.StatusCode);
        }
        finally
        {
            await SetStateAsync("Drawn");
        }
    }

    [Fact]
    public async Task Matches_can_only_be_shown_after_a_draw()
    {
        await SetStateAsync("NotDrawn");
        await using (var db = factory.CreateDbContext())
        {
            await db.SantaPairings.ExecuteDeleteAsync();
        }

        var showWithoutDraw = await SetStateAsync("Drawn");
        var draw = await _andi.PostAsync("/api/admin/secret-santa/draw", null); // puts a draw back for the other tests

        Assert.Equal(HttpStatusCode.Conflict, showWithoutDraw.StatusCode);
        Assert.Equal("Draw the names first. There are no matches to show yet.",
            Assert.Single(await ApiErrors.MessagesAsync(showWithoutDraw)));
        Assert.Equal(HttpStatusCode.OK, draw.StatusCode);
    }

    [Fact]
    public async Task The_draw_needs_at_least_three_joined_people()
    {
        var drawBefore = await StoredDrawAsync();
        // For a moment, only Andi and Mika have joined.
        var others = (await JoinedSlugsAsync()).Except(["andi", "mika"]).ToList();
        await SetStatusAsync(ParticipantStatus.Invited, others);
        try
        {
            var response = await _andi.PostAsync("/api/admin/secret-santa/draw", null);

            Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
            Assert.Equal(RunSecretSantaDrawEndpoint.NotEnoughPeople, Assert.Single(await ApiErrors.MessagesAsync(response)));
            Assert.Equal(drawBefore.ToHashSet(), (await StoredDrawAsync()).ToHashSet()); // the old draw is untouched
        }
        finally
        {
            await SetStatusAsync(ParticipantStatus.Joined, others);
        }
    }

    private async Task SetStatusAsync(ParticipantStatus status, List<string> slugs)
    {
        await using var db = factory.CreateDbContext();
        await db.Participants.Where(person => slugs.Contains(person.Slug))
            .ExecuteUpdateAsync(person => person.SetProperty(p => p.Status, status));
    }

    [Fact]
    public async Task An_unknown_state_is_a_validation_error()
    {
        var response = await SetStateAsync("Shuffled");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
