using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>GET /api/secret-santa/ring</c> (signed in): the whole draw, giver to receiver, but only once the Host has
/// revealed it after the exchange. Before that it's a 404, as if it didn't exist.
/// </summary>
public sealed class GetGiftRingEndpoint(PartyDbContext db) : EndpointWithoutRequest<List<GiftPair>>
{
    public override void Configure()
    {
        Get("/api/secret-santa/ring");
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var state = await db.PartyDetails.Select(party => party.SecretSantaState).SingleAsync(ct);
        if (state != SecretSantaState.Revealed)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        var ring = await db.SantaPairings
            .OrderBy(pairing => pairing.Giver.Id)
            .Select(pairing => new GiftPair(pairing.Giver.Slug, pairing.Receiver.Slug))
            .ToListAsync(ct);

        await Send.OkAsync(ring, ct);
    }
}
