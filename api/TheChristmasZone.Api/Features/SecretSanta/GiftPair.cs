namespace TheChristmasZone.Api.Features.SecretSanta;

/// <summary>
/// Who buys for whom, by slug. Matches the frontend's <c>SantaPairing</c> type
/// (web/src/lib/features/secret-santa/santaPairing.ts), so it's also the gift ring's response.
/// </summary>
public sealed record GiftPair(string GiverSlug, string ReceiverSlug);
