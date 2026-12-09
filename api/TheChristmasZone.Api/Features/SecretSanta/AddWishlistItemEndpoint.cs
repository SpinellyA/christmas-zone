using FastEndpoints;
using Microsoft.EntityFrameworkCore;
using TheChristmasZone.Api.Data;
using TheChristmasZone.Api.Shared.Security;
using TheChristmasZone.Api.Shared.Text;

namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// <c>POST /api/my/wishlist</c> (signed in): adds a wish to the end of your own wishlist (whose is read from the
/// session token). 409 once the names are drawn. Answers 201 with the saved wish.
/// </summary>
public sealed class AddWishlistItemEndpoint(PartyDbContext db)
    : Endpoint<WishlistItemRequest, WishlistItemResponse>
{
    public override void Configure()
    {
        Post("/api/my/wishlist");
    }

    public override async Task HandleAsync(WishlistItemRequest request, CancellationToken ct)
    {
        if (await WishlistLock.IsLockedAsync(db, ct))
        {
            ThrowError(WishlistLock.LockedMessage, StatusCodes.Status409Conflict);
        }

        var mySlug = SignedInFriend.SlugOf(User);
        var me = await db.Participants.FirstAsync(person => person.Slug == mySlug, ct);
        var lastPosition = await db.WishlistItems
            .Where(item => item.ParticipantId == me.Id)
            .MaxAsync(item => (int?)item.Position, ct) ?? 0;

        var item = new WishlistItem
        {
            Id = Guid.NewGuid(),
            Participant = me,
            Position = lastPosition + 1,
            Title = request.Title.Trim(),
            Note = TextInput.Optional(request.Note),
            PriceHint = TextInput.Optional(request.PriceHint)
        };
        db.WishlistItems.Add(item);
        await db.SaveChangesAsync(ct);

        await Send.ResponseAsync(WishlistItemResponse.From(item), StatusCodes.Status201Created, ct);
    }
}
