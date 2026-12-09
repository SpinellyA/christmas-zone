using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Events;
using TheChristmasZone.Api.Features.LiveUpdates;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.Party;

/// <summary>
/// <c>PUT /api/admin/party/dates</c> (Host): moves the party. Events are stored relative to the start, so the whole
/// program moves with it, and so do the gifts-due and awards times. Shortening the party so an event would start
/// after the end is refused (409) until that event is moved. Everyone hears <c>PartyChanged</c>.
/// </summary>
public sealed class SetPartyDatesEndpoint(PartyDbContext db, PartyBroadcaster live) : Endpoint<SetPartyDatesRequest, PartyDetailsResponse>
{
    public override void Configure()
    {
        Put("/api/admin/party/dates");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(SetPartyDatesRequest request, CancellationToken ct)
    {
        var startsAt = request.StartsAt.ToUniversalTime();
        var endsAt = request.EndsAt.ToUniversalTime();
        var length = EventTimes.PartyLengthMinutes(startsAt, endsAt);

        var outside = await db.PartyEvents
            .Where(partyEvent => partyEvent.StartOffsetMinutes >= length)
            .OrderBy(partyEvent => partyEvent.StartOffsetMinutes)
            .Select(partyEvent => partyEvent.Title)
            .FirstOrDefaultAsync(ct);
        if (outside is not null)
        {
            ThrowError($"\"{outside}\" would start after the party ends. Move it earlier first.", StatusCodes.Status409Conflict);
        }

        var party = await db.PartyDetails.SingleAsync(ct);
        var shift = startsAt - party.StartsAt;
        party.StartsAt = startsAt;
        party.EndsAt = endsAt;
        party.GiftsDueAt += shift;
        party.ExchangeAt += shift;
        party.AwardsRevealAt += shift;
        await db.SaveChangesAsync(ct);
        // Saved, so tell the open pages even if the Host hangs up (hence no ct).
        await live.PartyChangedAsync(CancellationToken.None);

        await Send.OkAsync((await PartyDetailsReader.ReadAsync(db, ct))!, ct);
    }
}
