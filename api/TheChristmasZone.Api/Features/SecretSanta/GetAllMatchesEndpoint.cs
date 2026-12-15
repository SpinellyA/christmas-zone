using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>GET /api/admin/secret-santa/matches</c> (Host): who buys for whom, before the reveal too. Empty until names have
/// been drawn. Friends only get the whole ring once it's revealed (<see cref="GetGiftRingEndpoint"/>).
/// </summary>
public sealed class GetAllMatchesEndpoint(PartyDbContext db) : EndpointWithoutRequest<List<GiftPair>>
{
    public override void Configure()
    {
        Get("/api/admin/secret-santa/matches");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        // By the giver's name, so the order says nothing about the ring.
        var matches = await db.SantaPairings
            .OrderBy(pairing => pairing.Giver.Slug)
            .Select(pairing => new GiftPair(pairing.Giver.Slug, pairing.Receiver.Slug))
            .ToListAsync(ct);

        await Send.OkAsync(matches, ct);
    }
}
