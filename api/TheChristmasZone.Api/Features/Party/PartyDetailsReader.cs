using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Party;

/// <summary>The public party details, as <c>GET /api/party</c> and the Host's date change answer them.</summary>
public static class PartyDetailsReader
{
    /// <summary>Null when there's no party row (a database that was never seeded).</summary>
    public static async Task<PartyDetailsResponse?> ReadAsync(PartyDbContext db, CancellationToken ct)
    {
        var party = await db.PartyDetails.AsNoTracking().FirstOrDefaultAsync(ct);
        if (party is null)
        {
            return null;
        }

        var exchangeAt = await GiftExchangeTime.StartAsync(db, party.StartsAt, ct) ?? party.ExchangeAt;
        return new PartyDetailsResponse(
            party.Name,
            party.ShortName,
            party.Tagline,
            party.StartsAt,
            party.EndsAt,
            party.IsDateConfirmed,
            party.SecretSantaDrawOn,
            party.SecretSantaDrawOn,
            party.GiftsDueAt,
            exchangeAt,
            party.AwardsRevealAt,
            party.GiftBudget,
            party.SecretSantaRules);
    }
}
