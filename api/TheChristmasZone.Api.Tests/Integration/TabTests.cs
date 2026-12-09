using System.Net;
using System.Net.Http.Json;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Potluck;
using TheChristmasZone.Api.Features.Tab;
using TheChristmasZone.Api.Tests.Infrastructure;
using TheChristmasZone.Api.Tests.TestData;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>
/// The Tab over HTTP: the numbers from the test potluck (₱1,800 on the tab, twelve joined friends, so ₱150 each), tanks,
/// agreeing (and agreements going stale), the Host's paid marks and lock, and who may see it. Every test puts back what
/// it changed.
/// </summary>
[Collection(WritesCollection.Name)]
public sealed class TabTests(PartyApiFactory factory) : IAsyncLifetime
{
    private HttpClient _mika = null!;
    private HttpClient _andi = null!;

    public async Task InitializeAsync()
    {
        _mika = await factory.CreateSignedInClientAsync();
        _andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
    }

    public async Task DisposeAsync()
    {
        await _andi.PutAsJsonAsync("/api/admin/tab/lock", new { locked = false });
        await _mika.PutAsJsonAsync("/api/tab/me", new { agreed = false, tankAmount = (int?)null });
    }

    private async Task<TabResponse> TabAsync(HttpClient? client = null) =>
        (await (client ?? _mika).GetFromJsonAsync<TabResponse>("/api/tab", ApiJson.Options))!;

    private static TabMemberResponse LineOf(TabResponse tab, string slug) => tab.Members.Single(line => line.Participant.Slug == slug);

    [Fact]
    public async Task The_tab_splits_the_claimed_unwaived_seats_evenly_and_nets_out_what_each_fronted()
    {
        var tab = await TabAsync();

        Assert.Equal((TestPotluck.Total, 150, false), (tab.Total, tab.FairShare, tab.Locked));
        Assert.Equal(TestFriends.JoinedSlugs.Order(), tab.Members.Select(line => line.Participant.Slug));
        Assert.Equal(["Baked ham", "Hot chocolate bar"], tab.PotLines.Select(line => line.Label));
        Assert.Equal((150, 1200, -1050), (LineOf(tab, "andi").Share, LineOf(tab, "andi").Fronted, LineOf(tab, "andi").Net));
        Assert.Equal((0, 150), (LineOf(tab, "drew").Fronted, LineOf(tab, "drew").Net)); // his cookies are waived
        Assert.Equal(0, tab.Members.Sum(line => line.Net));
        Assert.All(tab.Members, line => Assert.Equal(TabStatus.Pending, line.Status));
    }

    [Fact]
    public async Task A_tank_pays_its_amount_and_the_others_split_the_rest_to_the_peso()
    {
        var response = await _mika.PutAsJsonAsync("/api/tab/me", new { agreed = true, tankAmount = 300 });
        var tab = (await response.Content.ReadFromJsonAsync<TabResponse>(ApiJson.Options))!;

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var mika = LineOf(tab, "mika");
        Assert.Equal((300, 300, true, TabStatus.Agreed, (int?)300, false),
            (mika.Share, mika.TankAmount, mika.TankActive, mika.Status, mika.AgreedNet, mika.AgreementStale));
        // ₱1,500 left for eleven: ₱136 each, and the 4 leftover pesos to the first four by slug.
        Assert.Equal([137, 137, 137, 137, 136, 136, 136, 136, 136, 136, 136],
            tab.Members.Where(line => line.Participant.Slug != "mika").Select(line => line.Share));
        Assert.Equal(TestPotluck.Total, tab.Members.Sum(line => line.Share));
    }

    [Fact]
    public async Task A_tank_below_the_fair_share_or_above_the_total_is_refused()
    {
        var tooSmall = await _mika.PutAsJsonAsync("/api/tab/me", new { agreed = false, tankAmount = 149 });
        var tooBig = await _mika.PutAsJsonAsync("/api/tab/me", new { agreed = false, tankAmount = 1801 });

        Assert.Equal(HttpStatusCode.BadRequest, tooSmall.StatusCode);
        Assert.Contains("A tank has to be at least the fair share (₱150).", await ApiErrors.MessagesAsync(tooSmall));
        Assert.Equal(HttpStatusCode.BadRequest, tooBig.StatusCode);
        Assert.Null(LineOf(await TabAsync(), "mika").TankAmount);
    }

    [Fact]
    public async Task An_agreement_goes_stale_when_the_numbers_move()
    {
        var dex = await factory.CreateSignedInClientAsync("Dex");
        await _mika.PutAsJsonAsync("/api/tab/me", new { agreed = true, tankAmount = (int?)null });
        var opened = await dex.PostAsJsonAsync("/api/potluck/seats", new { category = "Mains", label = "Lechon", price = 1200 });
        var seat = (await opened.Content.ReadFromJsonAsync<PotluckSlotResponse>(ApiJson.Options))!;
        try
        {
            await dex.PostAsJsonAsync($"/api/potluck/seats/{seat.Id}/claim", new { waive = false });

            var mika = LineOf(await TabAsync(), "mika");

            Assert.Equal((TabStatus.Agreed, (int?)150, 250, true), (mika.Status, mika.AgreedNet, mika.Net, mika.AgreementStale));
        }
        finally
        {
            await _andi.DeleteAsync($"/api/potluck/seats/{seat.Id}");
        }
    }

    [Fact]
    public async Task The_Host_marks_friends_paid_and_unpaid()
    {
        var paid = await _andi.PutAsJsonAsync("/api/admin/tab/mika", new { paid = true });
        var paidStatus = LineOf((await paid.Content.ReadFromJsonAsync<TabResponse>(ApiJson.Options))!, "mika").Status;
        var unpaid = await _andi.PutAsJsonAsync("/api/admin/tab/mika", new { paid = false });
        var unknown = await _andi.PutAsJsonAsync("/api/admin/tab/santa", new { paid = true });
        var invitedOnly = await _andi.PutAsJsonAsync("/api/admin/tab/nova", new { paid = true });

        Assert.Equal(TabStatus.Paid, paidStatus);
        Assert.Equal(TabStatus.Pending, LineOf((await unpaid.Content.ReadFromJsonAsync<TabResponse>(ApiJson.Options))!, "mika").Status);
        Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, invitedOnly.StatusCode);
    }

    [Fact]
    public async Task While_locked_tanks_hold_still_but_friends_can_still_agree()
    {
        await _andi.PutAsJsonAsync("/api/admin/tab/lock", new { locked = true });

        var tank = await _mika.PutAsJsonAsync("/api/tab/me", new { agreed = true, tankAmount = 500 });
        var agree = await _mika.PutAsJsonAsync("/api/tab/me", new { agreed = true, tankAmount = (int?)null });
        var tab = (await agree.Content.ReadFromJsonAsync<TabResponse>(ApiJson.Options))!;

        Assert.Equal(HttpStatusCode.Conflict, tank.StatusCode);
        Assert.Contains(TabLock.LockedMessage, await ApiErrors.MessagesAsync(tank));
        Assert.Equal(HttpStatusCode.OK, agree.StatusCode);
        Assert.True(tab.Locked);
        Assert.Equal(TabStatus.Agreed, LineOf(tab, "mika").Status);
    }

    [Fact]
    public async Task The_tab_is_only_for_signed_in_friends()
    {
        var anonymous = await factory.CreateClient().GetAsync("/api/tab");
        var tv = await (await factory.CreateDisplayClientAsync()).GetAsync("/api/tab");
        var friendLocks = await _mika.PutAsJsonAsync("/api/admin/tab/lock", new { locked = true });
        var friendMarksPaid = await _mika.PutAsJsonAsync("/api/admin/tab/mika", new { paid = true });

        Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, tv.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, friendLocks.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, friendMarksPaid.StatusCode);
    }

    [Fact]
    public async Task Friends_hear_TabChanged_with_no_amounts_and_the_TV_hears_nothing()
    {
        await using var tv = await HubListener.ConnectAsync(
            factory.CreateHubConnection(await factory.CreateDisplayTokenAsync(), tokenInQueryString: true));
        await using var sky = await HubListener.ConnectAsync(factory.CreateHubConnection(await factory.SignInAsync("Sky")));

        await _mika.PutAsJsonAsync("/api/tab/me", new { agreed = true, tankAmount = 400 });
        await _andi.PutAsJsonAsync("/api/admin/tab/lock", new { locked = true });
        await _andi.PutAsJsonAsync("/api/admin/tab/lock", new { locked = false });
        var fence = await _andi.PostAsJsonAsync("/api/admin/announcements",
            new { tag = "Info", title = "Tab fence", body = "Fence.", isPinned = false });
        await tv.WaitForAsync(PartyHubEvents.AnnouncementPosted, message => message.PayloadJson!.Contains("Tab fence"));
        await sky.WaitForAsync(PartyHubEvents.AnnouncementPosted, message => message.PayloadJson!.Contains("Tab fence"));

        Assert.Equal(HttpStatusCode.Created, fence.StatusCode);
        var heard = sky.Heard.Where(message => message.Event == PartyHubEvents.TabChanged).ToList();
        Assert.Equal(3, heard.Count);
        Assert.All(heard, message => Assert.Null(message.PayloadJson));
        Assert.DoesNotContain(tv.Heard, message => message.Event == PartyHubEvents.TabChanged);
    }
}
