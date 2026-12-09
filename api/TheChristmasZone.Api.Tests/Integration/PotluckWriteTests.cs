using System.Net;
using System.Net.Http.Json;
using TheChristmasZone.Api.Features.Potluck;
using TheChristmasZone.Api.Features.Tab;
using TheChristmasZone.Api.Tests.Infrastructure;
using TheChristmasZone.Api.Tests.TestData;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>
/// The potluck table: anyone opens a seat with a price, one person claims it (waiving it or setting its real cost),
/// only the claimer changes or releases it, the opener or the Host removes it, and the Host edits any seat.
/// Each test opens its own seats, so the test party's table stays as it was.
/// </summary>
[Collection(WritesCollection.Name)]
public sealed class PotluckWriteTests(PartyApiFactory factory)
{
    private static async Task<List<PotluckSlotResponse>> SeatsAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<List<PotluckSlotResponse>>("/api/potluck", ApiJson.Options))!;

    private static async Task<PotluckSlotResponse> OpenAsync(HttpClient client, string label, int price, string category = "Mains")
    {
        var response = await client.PostAsJsonAsync("/api/potluck/seats", new { category, label, price });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<PotluckSlotResponse>(ApiJson.Options))!;
    }

    [Fact]
    public async Task The_table_lists_every_seat_by_category_in_menu_order()
    {
        var mika = await factory.CreateSignedInClientAsync();

        var seats = await SeatsAsync(mika);

        Assert.Equal(
            seats.Select(seat => PotluckCategories.OrderOf(seat.Category)).Order(),
            seats.Select(seat => PotluckCategories.OrderOf(seat.Category)));
        Assert.Contains(seats, seat => seat is { Label: "Baked ham", Price: 1200, ClaimedBySlug: "andi", Waived: false });
        Assert.Contains(seats, seat => seat is { Label: "Cookies, a lot", ClaimedBySlug: "drew", Waived: true });
        Assert.Contains(seats, seat => seat is { Category: PotluckCategories.IceAndUtilities, Label: "Ice", ClaimedBySlug: null });
    }

    [Fact]
    public async Task Any_friend_opens_a_seat_and_it_starts_unclaimed()
    {
        var mika = await factory.CreateSignedInClientAsync();

        var lechon = await OpenAsync(mika, "  Lechon ", 6500);

        Assert.Equal(new PotluckSlotResponse(lechon.Id, "Mains", "Lechon", 6500, "mika", null, false), lechon);
        Assert.Contains(lechon, await SeatsAsync(mika));
    }

    [Fact]
    public async Task A_seat_needs_a_real_category_a_label_and_a_price_in_range()
    {
        var mika = await factory.CreateSignedInClientAsync();

        var badCategory = await mika.PostAsJsonAsync("/api/potluck/seats", new { category = "Ice", label = "Ice", price = 0 });
        var noLabel = await mika.PostAsJsonAsync("/api/potluck/seats", new { category = "Mains", label = " ", price = 0 });
        var negative = await mika.PostAsJsonAsync("/api/potluck/seats", new { category = "Mains", label = "Ham", price = -1 });

        Assert.Equal(HttpStatusCode.BadRequest, badCategory.StatusCode);
        Assert.Contains(PotluckCategories.PickOne, await ApiErrors.MessagesAsync(badCategory));
        Assert.Equal(HttpStatusCode.BadRequest, noLabel.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, negative.StatusCode);
        Assert.Contains(PotluckPrices.OutOfRange, await ApiErrors.MessagesAsync(negative));
    }

    [Fact]
    public async Task One_person_per_seat_with_the_real_price_and_only_the_claimer_changes_or_releases_it()
    {
        var mika = await factory.CreateSignedInClientAsync();
        var dex = await factory.CreateSignedInClientAsync("Dex");
        var seat = await OpenAsync(mika, "Leche flan", 400, "Desserts");

        var claim = await dex.PostAsJsonAsync($"/api/potluck/seats/{seat.Id}/claim", new { waive = false, price = 450 });
        var secondClaim = await mika.PostAsJsonAsync($"/api/potluck/seats/{seat.Id}/claim", new { waive = true });
        var changeByOther = await mika.PutAsJsonAsync($"/api/potluck/seats/{seat.Id}/claim", new { waive = true });
        var waive = await dex.PutAsJsonAsync($"/api/potluck/seats/{seat.Id}/claim", new { waive = true });
        var releaseByOther = await mika.DeleteAsync($"/api/potluck/seats/{seat.Id}/claim");
        var release = await dex.DeleteAsync($"/api/potluck/seats/{seat.Id}/claim");

        Assert.Equal(HttpStatusCode.OK, claim.StatusCode);
        Assert.Equal(new PotluckSlotResponse(seat.Id, "Desserts", "Leche flan", 450, "mika", "dex", false),
            await claim.Content.ReadFromJsonAsync<PotluckSlotResponse>(ApiJson.Options));
        Assert.Equal(HttpStatusCode.Conflict, secondClaim.StatusCode);
        Assert.Contains(PotluckMessages.AlreadyClaimed, await ApiErrors.MessagesAsync(secondClaim));
        Assert.Equal(HttpStatusCode.Forbidden, changeByOther.StatusCode);
        Assert.True((await waive.Content.ReadFromJsonAsync<PotluckSlotResponse>(ApiJson.Options))!.Waived);
        Assert.Equal(HttpStatusCode.Forbidden, releaseByOther.StatusCode);
        Assert.Equal(new PotluckSlotResponse(seat.Id, "Desserts", "Leche flan", 450, "mika", null, false),
            await release.Content.ReadFromJsonAsync<PotluckSlotResponse>(ApiJson.Options));
    }

    [Fact]
    public async Task Claiming_needs_a_real_seat_and_a_price_in_range()
    {
        var mika = await factory.CreateSignedInClientAsync();
        var seat = await OpenAsync(mika, "Salad", 0, "Sides");

        var noSeat = await mika.PostAsJsonAsync($"/api/potluck/seats/{Guid.NewGuid()}/claim", new { waive = false });
        var badPrice = await mika.PostAsJsonAsync($"/api/potluck/seats/{seat.Id}/claim", new { waive = false, price = 2_000_000 });

        Assert.Equal(HttpStatusCode.NotFound, noSeat.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, badPrice.StatusCode);
    }

    [Fact]
    public async Task The_opener_removes_an_unclaimed_seat_and_the_Host_any_seat_but_nobody_else()
    {
        var mika = await factory.CreateSignedInClientAsync();
        var dex = await factory.CreateSignedInClientAsync("Dex");
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        var mine = await OpenAsync(mika, "Spare plates", 150, PotluckCategories.IceAndUtilities);
        var claimed = await OpenAsync(mika, "Cheese platter", 900, "Sides");
        await dex.PostAsJsonAsync($"/api/potluck/seats/{claimed.Id}/claim", new { waive = false });

        var byStranger = await dex.DeleteAsync($"/api/potluck/seats/{mine.Id}");
        var byOpenerOnceClaimed = await mika.DeleteAsync($"/api/potluck/seats/{claimed.Id}");
        var byOpener = await mika.DeleteAsync($"/api/potluck/seats/{mine.Id}");
        var byHost = await andi.DeleteAsync($"/api/potluck/seats/{claimed.Id}");

        Assert.Equal(HttpStatusCode.Forbidden, byStranger.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, byOpenerOnceClaimed.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, byOpener.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, byHost.StatusCode);
        Assert.DoesNotContain(await SeatsAsync(mika), seat => seat.Id == mine.Id || seat.Id == claimed.Id);
    }

    [Fact]
    public async Task The_Host_edits_any_seat_and_a_friend_cannot()
    {
        var mika = await factory.CreateSignedInClientAsync();
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        var seat = await OpenAsync(mika, "Soda", 200, "Drinks");

        var byFriend = await mika.PutAsJsonAsync($"/api/admin/potluck/seats/{seat.Id}", new { category = "Drinks", label = "Cola", price = 1 });
        var byHost = await andi.PutAsJsonAsync($"/api/admin/potluck/seats/{seat.Id}", new { category = "Drinks", label = "Soda (2 L x 3)", price = 270 });

        Assert.Equal(HttpStatusCode.Forbidden, byFriend.StatusCode);
        Assert.Equal(new PotluckSlotResponse(seat.Id, "Drinks", "Soda (2 L x 3)", 270, "mika", null, false),
            await byHost.Content.ReadFromJsonAsync<PotluckSlotResponse>(ApiJson.Options));
    }

    [Fact]
    public async Task While_the_tab_is_locked_prices_claims_and_waivers_hold_still_but_new_seats_can_open()
    {
        var mika = await factory.CreateSignedInClientAsync();
        var dex = await factory.CreateSignedInClientAsync("Dex");
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        var open = await OpenAsync(mika, "Garlic rice", 300, "Sides");
        var claimed = await OpenAsync(mika, "Bibingka", 500, "Desserts");
        await dex.PostAsJsonAsync($"/api/potluck/seats/{claimed.Id}/claim", new { waive = false });

        await andi.PutAsJsonAsync("/api/admin/tab/lock", new { locked = true });
        try
        {
            var claim = await mika.PostAsJsonAsync($"/api/potluck/seats/{open.Id}/claim", new { waive = false });
            var waive = await dex.PutAsJsonAsync($"/api/potluck/seats/{claimed.Id}/claim", new { waive = true });
            var release = await dex.DeleteAsync($"/api/potluck/seats/{claimed.Id}/claim");
            var price = await andi.PutAsJsonAsync($"/api/admin/potluck/seats/{claimed.Id}", new { category = "Desserts", label = "Bibingka", price = 1 });
            var remove = await andi.DeleteAsync($"/api/potluck/seats/{claimed.Id}");
            var rename = await andi.PutAsJsonAsync($"/api/admin/potluck/seats/{claimed.Id}", new { category = "Desserts", label = "Bibingka!", price = 500 });
            var newSeat = await mika.PostAsJsonAsync("/api/potluck/seats", new { category = "Drinks", label = "Water", price = 0 });

            foreach (var refused in new[] { claim, waive, release, price, remove })
            {
                Assert.Equal(HttpStatusCode.Conflict, refused.StatusCode);
                Assert.Contains(TabLock.LockedMessage, await ApiErrors.MessagesAsync(refused));
            }

            Assert.Equal(HttpStatusCode.OK, rename.StatusCode);
            Assert.Equal(HttpStatusCode.Created, newSeat.StatusCode);
        }
        finally
        {
            await andi.PutAsJsonAsync("/api/admin/tab/lock", new { locked = false });
            await dex.DeleteAsync($"/api/potluck/seats/{claimed.Id}/claim");
        }
    }

    [Fact]
    public async Task Two_friends_claiming_at_once_get_one_seat_between_them()
    {
        var mika = await factory.CreateSignedInClientAsync();
        var friends = await Task.WhenAll(TestFriends.Guests.Take(6).Select(guest => factory.CreateSignedInClientAsync(guest.Tag)));
        var seat = await OpenAsync(mika, "Fruit salad", 350, "Desserts");

        var answers = await Task.WhenAll(friends.Select(friend =>
            friend.PostAsJsonAsync($"/api/potluck/seats/{seat.Id}/claim", new { waive = false })));

        Assert.Single(answers, answer => answer.StatusCode == HttpStatusCode.OK);
        Assert.All(answers.Where(answer => answer.StatusCode != HttpStatusCode.OK),
            answer => Assert.Equal(HttpStatusCode.Conflict, answer.StatusCode));
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        await andi.DeleteAsync($"/api/potluck/seats/{seat.Id}"); // leave the tab as it was
    }
}
