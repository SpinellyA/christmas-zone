namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>A wish with nothing that says whose it is: no name, and no id to look up.</summary>
public sealed record AnonymousWishResponse(string Title, string? Note, string? PriceHint);