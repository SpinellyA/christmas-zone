using System.Net;
using System.Net.Http.Json;
using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Features.Party;
using TheChristmasZone.Api.Tests.Infrastructure;

namespace TheChristmasZone.Api.Tests.Integration;

/// <summary>The Host moves the party: the dates are stored, and the whole program moves with the start.</summary>
[Collection(WritesCollection.Name)]
public sealed class PartyDatesTests(PartyApiFactory factory)
{
    private static readonly DateTimeOffset Start = PartyNight.At(19, 0);
    private static readonly DateTimeOffset End = PartyNight.At(3, 0);

    [Fact]
    public async Task Moving_the_start_moves_every_event_and_everyone_hears_PartyChanged()
    {
        var snapshot = await factory.ChangePartyAsync(_ => { });
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);
        await using var tv = await HubListener.ConnectAsync(
            factory.CreateHubConnection(await factory.CreateDisplayTokenAsync(), tokenInQueryString: true));
        var eventsBefore = (await factory.CreateClient().GetFromJsonAsync<List<EventResponse>>("/api/events", ApiJson.Options))!;
        var partyBefore = (await factory.CreateClient().GetFromJsonAsync<PartyDetailsResponse>("/api/party", ApiJson.Options))!;
        try
        {
            var shift = TimeSpan.FromDays(1) - TimeSpan.FromHours(1); // the next day, an hour earlier
            var response = await andi.PutAsJsonAsync("/api/admin/party/dates", new { startsAt = Start + shift, endsAt = End + shift });
            var party = (await response.Content.ReadFromJsonAsync<PartyDetailsResponse>(ApiJson.Options))!;
            var events = (await factory.CreateClient().GetFromJsonAsync<List<EventResponse>>("/api/events", ApiJson.Options))!;

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.Equal((Start + shift, End + shift), (party.StartsAt, party.EndsAt));
            Assert.Equal(partyBefore.ExchangeAt + shift, party.ExchangeAt);
            Assert.Equal(partyBefore.AwardsRevealAt + shift, party.AwardsRevealAt);
            Assert.All(events, partyEvent => Assert.Equal(
                eventsBefore.Single(old => old.Slug == partyEvent.Slug).StartsAt + shift, partyEvent.StartsAt));
            Assert.Equal(events.Single(partyEvent => partyEvent.Type == EventType.GiftExchange).StartsAt, party.ExchangeAt);
            await tv.WaitForAsync(PartyHubEvents.PartyChanged);
        }
        finally
        {
            await factory.RestorePartyAsync(snapshot);
        }
    }

    [Fact]
    public async Task Bad_dates_are_refused()
    {
        var andi = await factory.CreateSignedInClientAsync(PartyApiFactory.Andi);

        var backwards = await andi.PutAsJsonAsync("/api/admin/party/dates", new { startsAt = Start, endsAt = Start.AddHours(-1) });
        var tooLong = await andi.PutAsJsonAsync("/api/admin/party/dates", new { startsAt = Start, endsAt = Start.AddHours(25) });
        // The midnight toast is 5 hours in: a 4-hour party would leave it after the end.
        var tooShort = await andi.PutAsJsonAsync("/api/admin/party/dates", new { startsAt = Start, endsAt = Start.AddHours(4) });

        Assert.Equal(HttpStatusCode.BadRequest, backwards.StatusCode);
        Assert.Contains(PartyDateRules.EndsBeforeStart, await ApiErrors.MessagesAsync(backwards));
        Assert.Equal(HttpStatusCode.BadRequest, tooLong.StatusCode);
        Assert.Contains(PartyDateRules.TooLong, await ApiErrors.MessagesAsync(tooLong));
        Assert.Equal(HttpStatusCode.Conflict, tooShort.StatusCode);
        Assert.Contains("\"Midnight toast and group photo\" would start after the party ends. Move it earlier first.",
            await ApiErrors.MessagesAsync(tooShort));
        var party = await factory.CreateClient().GetFromJsonAsync<PartyDetailsResponse>("/api/party", ApiJson.Options);
        Assert.Equal((Start, End), (party!.StartsAt, party.EndsAt));
    }
}
