namespace TheChristmasZone.Api.Features.Party;

/// <summary>Matches the frontend's <c>PartyDetails</c> type (web/src/lib/features/party/partyDetails.ts).</summary>
/// <param name="SecretSantaDrawOn">The draw date (the names are drawn and wishlists lock).</param>
/// <param name="WishlistLocksOn">The same moment as <paramref name="SecretSantaDrawOn"/>; kept for the current web app.</param>
/// <param name="ExchangeAt">When the Gift exchange event starts (the stored fallback if there's no such event).</param>
public sealed record PartyDetailsResponse(
    string Name,
    string ShortName,
    string Tagline,
    DateTimeOffset StartsAt,
    DateTimeOffset EndsAt,
    bool IsDateConfirmed,
    DateTimeOffset SecretSantaDrawOn,
    DateTimeOffset WishlistLocksOn,
    DateTimeOffset GiftsDueAt,
    DateTimeOffset ExchangeAt,
    DateTimeOffset AwardsRevealAt,
    string GiftBudget,
    IReadOnlyList<string> SecretSantaRules);
