using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;
using TheChristmasZone.Api.Shared.Text;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>PUT /api/my/wishlist/{id}</c> (signed in): changes one of your own wishes. Someone else's wish is a 404,
/// as if it didn't exist. 409 once the names are drawn.
/// </summary>
public sealed class EditWishlistItemEndpoint(PartyDbContext db)
    : Endpoint<WishlistItemRequest, WishlistItemResponse>
{
    public override void Configure()
    {
        Put("/api/my/wishlist/{id}");
    }

    public override async Task HandleAsync(WishlistItemRequest request, CancellationToken ct)
    {
        if (await WishlistLock.IsLockedAsync(db, ct))
        {
            ThrowError(WishlistLock.LockedMessage, StatusCodes.Status409Conflict);
        }

        var mySlug = SignedInFriend.SlugOf(User);
        var item = await db.WishlistItems
            .FirstOrDefaultAsync(item => item.Id == request.Id && item.Participant.Slug == mySlug, ct);
        if (item is null)
        {
            await Send.NotFoundAsync(ct);
            return;
        }

        item.Title = request.Title.Trim();
        item.Note = TextInput.Optional(request.Note);
        item.PriceHint = TextInput.Optional(request.PriceHint);
        await db.SaveChangesAsync(ct);

        await Send.OkAsync(WishlistItemResponse.From(item), ct);
    }
}
