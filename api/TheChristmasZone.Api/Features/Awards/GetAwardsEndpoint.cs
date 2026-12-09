using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.Awards;

/// <summary>
/// <c>GET /api/awards</c> (signed in): the superlatives. Before the reveal time (server clock) only their names;
/// from then on the descriptions and winners too (still null for an award nobody has won yet).
/// Nothing is written: unsealing is just the time passing.
/// </summary>
public sealed class GetAwardsEndpoint(PartyDbContext db, TimeProvider clock) : EndpointWithoutRequest<AwardsResponse>
{
    public override void Configure()
    {
        Get("/api/awards");
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var revealAt = await db.PartyDetails.Select(party => party.AwardsRevealAt).SingleAsync(ct);
        var isSealed = AwardSeal.IsSealed(clock.GetUtcNow(), revealAt);

        var awards = await db.Awards
            .OrderBy(award => award.Position)
            .Select(award => isSealed
                ? new AwardResponse(award.Name, null, null)
                : new AwardResponse(award.Name, award.Description, award.Winner == null ? null : award.Winner.Slug))
            .ToListAsync(ct);

        await Send.OkAsync(new AwardsResponse(isSealed, revealAt, awards), ct);
    }
}
