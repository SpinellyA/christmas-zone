namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// A wish as typed in the form. Adding (<c>POST /api/my/wishlist</c>) leaves <see cref="Id"/> empty;
/// editing (<c>PUT /api/my/wishlist/{id}</c>) takes it from the route.
/// </summary>
public sealed record WishlistItemRequest
{
    public Guid Id { get; init; }
    public string Title { get; init; } = "";
    public string? Note { get; init; }
    public string? PriceHint { get; init; }
}
