using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>DELETE /api/my/wishlist/{id}</c> (signed in): removes one of your own wishes (204). Someone else's is a 404.
/// 409 once the names are drawn.
/// </summary>
public sealed class RemoveWishlistItemEndpoint(PartyDbContext db)
    : Endpoint<RemoveWishlistItemRequest>
{
    public override void Configure()
    {
        Delete("/api/my/wishlist/{id}");
    }

    public override async Task HandleAsync(RemoveWishlistItemRequest request, CancellationToken ct)
    {
        if (await WishlistLock.IsLockedAsync(db, ct))
        {
            ThrowError(WishlistLock.LockedMessage, StatusCodes.Status409Conflict);
        }

        var mySlug = SignedInFriend.SlugOf(User);
        var removed = await db.WishlistItems
            .Where(item => item.Id == request.Id && item.Participant.Slug == mySlug)
            .ExecuteDeleteAsync(ct);

        if (removed == 0)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        await Send.NoContentAsync(ct);
    }
}
