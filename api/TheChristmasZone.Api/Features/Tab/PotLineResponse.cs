namespace TheChristmasZone.Api.Features.Tab;

/// <summary>One seat in the pot: claimed and not waived, so its price is part of the total.</summary>
/// <param name="ClaimedBy">The claimer's slug.</param>
public sealed record PotLineResponse(Guid SeatId, string Label, string Category, int Price, string ClaimedBy);
