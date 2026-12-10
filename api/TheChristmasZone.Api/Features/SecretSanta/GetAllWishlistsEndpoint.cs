using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>GET /api/admin/wishlists</c> (Host): every wishlist, without saying whose each one is. The lists come in a new
/// random order each time, so their place doesn't give anyone away either.
/// </summary>
public sealed class GetAllWishlistsEndpoint(PartyDbContext db) : EndpointWithoutRequest<List<List<AnonymousWishResponse>>>
{
    public override void Configure()
    {
        Get("/api/admin/wishlists");
        Policies(PartyPolicies.Host);
    }

    public override async Task HandleAsync(CancellationToken ct)
    {
        var items = await db.WishlistItems.AsNoTracking().ToListAsync(ct);

        var wishlists = items
            .GroupBy(item => item.ParticipantId)
            .Select(list => list
                .OrderBy(item => item.Position)
                .Select(item => new AnonymousWishResponse(item.Title, item.Note, item.PriceHint))
                .ToList())
            .ToArray();
        Random.Shared.Shuffle(wishlists);

        await Send.OkAsync([.. wishlists], ct);
    }
}