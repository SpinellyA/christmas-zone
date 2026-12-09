using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.SecretSanta;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>
/// The automatic Secret Santa, for real: the background check (<see cref="SecretSantaScheduler"/>) runs every second
/// against the API's database for the length of the test. The draw waits for three people, fires at the draw date and
/// locks wishlists; the ring is revealed when the gift exchange starts; the Host's override wins. Everything is put back.
/// (The shared test APIs keep the check switched off, so real-life dates can't move the test party.)
/// </summary>
[Collection(WritesCollection.Name)]
public sealed class SecretSantaScheduleIntegrationTests(PartyApiFactory factory)
{
    private static async Task<SecretSantaStateResponse> WaitForStateAsync(
        HttpClient client, Func<SecretSantaStateResponse, bool> done)
    {
        var giveUpAt = DateTime.UtcNow.AddSeconds(15);
        while (true)
        {
            var state = (await client.GetFromJsonAsync<SecretSantaStateResponse>("/api/secret-santa/state", ApiJson.Options))!;
            if (done(state) || DateTime.UtcNow > giveUpAt)
            {
                return state;
            }

            await Task.Delay(200);
        }
    }

    private async Task SetStatusAsync(ParticipantStatus status, List<string> slugs)
    {
        await using var db = factory.CreateDbContext();
        await db.Participants.Where(person => slugs.Contains(person.Slug))
            .ExecuteUpdateAsync(person => person.SetProperty(p => p.Status, status));
    }

    [Fact]
    public async Task The_draw_waits_for_three_then_fires_at_the_draw_date_locks_wishlists_and_reveals_at_the_exchange()
    {
        var snapshot = await factory.ChangePartyAsync(party => party.SecretSantaState = SecretSantaState.NotDrawn);
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        var mika = await factory.CreateSignedInClientAsync();
        await using var listener = await HubListener.ConnectAsync(factory.CreateHubConnection(await factory.SignInAsync()));
        List<string> others;
        await using (var db = factory.CreateDbContext())
        {
            await db.SantaPairings.ExecuteDeleteAsync();
            others = await db.Participants
                .Where(person => person.Status == ParticipantStatus.Joined && person.Slug != "andi" && person.Slug != "mika")
                .Select(person => person.Slug)
                .ToListAsync();
        }

        await SetStatusAsync(ParticipantStatus.Invited, others); // only Andi and Mika are in, for now
        var scheduler = new SecretSantaScheduler(
            factory.Services.GetRequiredService<IServiceScopeFactory>(),
            new SecretSantaSettings(CheckEverySeconds: 1),
            TimeProvider.System,
            NullLogger<SecretSantaScheduler>.Instance);
        await scheduler.StartAsync(CancellationToken.None);
        var now = DateTimeOffset.UtcNow;
        try
        {
            // 1. The draw date passes with two people in: blocked, and the Host sees why.
            await andi.PutAsJsonAsync("/api/admin/secret-santa/draw-date", new { drawAt = now.AddSeconds(-1) });
            var blocked = await WaitForStateAsync(andi, state => state.DrawBlockedReason is not null);
            Assert.Equal((SecretSantaState.NotDrawn, SecretSantaStateResponse.BlockedNeedsThree, false),
                (blocked.State, blocked.DrawBlockedReason, blocked.WishlistsLocked));

            // 2. The others are in again: the next check draws, and wishlists lock.
            await SetStatusAsync(ParticipantStatus.Joined, others);
            var drawn = await WaitForStateAsync(mika, state => state.State == SecretSantaState.Drawn);

            Assert.Equal((SecretSantaState.Drawn, null, true), (drawn.State, drawn.DrawBlockedReason, drawn.WishlistsLocked));
            Assert.Equal(HttpStatusCode.OK, (await mika.GetAsync("/api/secret-santa/match")).StatusCode);
            Assert.Equal(HttpStatusCode.Conflict, (await mika.PostAsJsonAsync("/api/my/wishlist", new { title = "Too late" })).StatusCode);
            await listener.WaitForAsync(PartyHubEvents.SecretSantaChanged);

            // 3. It drew once: the next checks leave the ring alone.
            await using (var db = factory.CreateDbContext())
            {
                var ringBefore = await db.SantaPairings.OrderBy(pair => pair.Id).Select(pair => pair.Id).ToListAsync();
                await Task.Delay(2500);
                await using var again = factory.CreateDbContext();
                Assert.Equal(ringBefore, await again.SantaPairings.OrderBy(pair => pair.Id).Select(pair => pair.Id).ToListAsync());
            }

            // 4. The party is under way and the gift exchange starts: the ring is revealed.
            await andi.PutAsJsonAsync("/api/admin/party/dates", new { startsAt = now.AddHours(-1), endsAt = now.AddHours(5) });
            var exchange = await andi.PutAsJsonAsync("/api/admin/events/secret-santa-exchange",
                new { title = "Secret Santa exchange", type = "GiftExchange", startsAt = now.AddMinutes(-2) });
            Assert.Equal(HttpStatusCode.OK, exchange.StatusCode);

            var revealed = await WaitForStateAsync(mika, state => state.State == SecretSantaState.Revealed);
            Assert.Equal(SecretSantaState.Revealed, revealed.State);
            Assert.Equal(12, (await mika.GetFromJsonAsync<List<GiftPair>>("/api/secret-santa/ring", ApiJson.Options))!.Count);

            // 5. The Host's override wins: hidden again, it stays hidden.
            await andi.PutAsJsonAsync("/api/admin/secret-santa/state", new { state = "Drawn" });
            await Task.Delay(2500);
            Assert.Equal(SecretSantaState.Drawn,
                (await mika.GetFromJsonAsync<SecretSantaStateResponse>("/api/secret-santa/state", ApiJson.Options))!.State);
        }
        finally
        {
            await scheduler.StopAsync(CancellationToken.None);
            await SetStatusAsync(ParticipantStatus.Joined, others);
            await using (var db = factory.CreateDbContext())
            {
                await db.PartyEvents.Where(partyEvent => partyEvent.Slug == "secret-santa-exchange")
                    .ExecuteUpdateAsync(partyEvent => partyEvent.SetProperty(e => e.StartOffsetMinutes, 225)
                        .SetProperty(e => e.DurationMinutes, 45));
            }

            await factory.RestorePartyAsync(snapshot);
        }
    }
}
