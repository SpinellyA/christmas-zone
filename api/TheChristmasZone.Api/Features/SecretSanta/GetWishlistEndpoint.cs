using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>GET /api/wishlists/{slug}</c> (signed in): your own wishlist, or your Secret Santa match's once the names are
/// drawn. Anyone else's is a 403: wishlists are only for the person and their Santa.
/// </summary>
public sealed class GetWishlistEndpoint(PartyDbContext db) : Endpoint<GetWishlistRequest, List<WishlistItemResponse>>
{
    public override void Configure()
    {
        Get("/api/wishlists/{slug}");
    }

    public override async Task HandleAsync(GetWishlistRequest request, CancellationToken ct)
    {
        var mySlug = SignedInFriend.SlugOf(User);
        var slug = request.Slug.ToLowerInvariant();

        var isMine = slug == mySlug;
        var isMyMatch = !isMine && await MatchFinder.ReceiverSlugForAsync(db, mySlug, ct) == slug;
        if (!isMine && !isMyMatch)
        {
            await Send.ForbiddenAsync(ct);
            return;
        }

        var items = await db.WishlistItems
            .Where(item => item.Participant.Slug == slug)
            .OrderBy(item => item.Position)
            .Select(item => new WishlistItemResponse(item.Id, item.Title, item.Note, item.PriceHint))
            .ToListAsync(ct);

        await Send.OkAsync(items, ct);
    }
}
