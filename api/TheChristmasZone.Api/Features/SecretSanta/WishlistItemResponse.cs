namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>Matches the frontend's <c>WishlistItem</c> type (web/src/lib/features/secret-santa/wishlistItem.ts).</summary>
public sealed record WishlistItemResponse(Guid Id, string Title, string? Note, string? PriceHint)
{
    public static WishlistItemResponse From(WishlistItem item) => new(item.Id, item.Title, item.Note, item.PriceHint);
}
