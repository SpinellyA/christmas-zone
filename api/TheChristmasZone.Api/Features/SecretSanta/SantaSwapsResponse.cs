namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>Everything about swapping that one friend may know.</summary>
/// <param name="CanAsk">Who they can ask: everyone in the draw but themselves and their own match. It isn't narrowed down
/// to swaps that would work, because who's missing would point at their Secret Santa.</param>
/// <param name="SwappedWithSlug">Who they last swapped with in this draw, or null.</param>
public sealed record SantaSwapsResponse(
    IReadOnlyList<string> CanAsk,
    OutgoingSwapResponse? Outgoing,
    IReadOnlyList<IncomingSwapResponse> Incoming,
    string? SwappedWithSlug);
