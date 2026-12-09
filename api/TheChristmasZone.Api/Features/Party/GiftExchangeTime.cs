using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Features.Events;

namespace TheChristmasZone.Api.Features.Party;

/// <summary>When the gift exchange starts: the earliest Gift exchange event on the program, as a real time.</summary>
public static class GiftExchangeTime
{
    /// <summary>Null when the program has no Gift exchange event.</summary>
    public static async Task<DateTimeOffset?> StartAsync(PartyDbContext db, DateTimeOffset partyStartsAt, CancellationToken ct)
    {
        var offset = await db.PartyEvents
            .Where(partyEvent => partyEvent.Type == EventType.GiftExchange)
            .OrderBy(partyEvent => partyEvent.StartOffsetMinutes)
            .Select(partyEvent => (int?)partyEvent.StartOffsetMinutes)
            .FirstOrDefaultAsync(ct);

        return offset is null ? null : EventTimes.StartOf(partyStartsAt, offset.Value);
    }
}
