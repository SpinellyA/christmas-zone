using TheChristmasZone.Api.Features.SecretSanta;
using TheChristmasZone.Api.Shared.Time;

namespace TheChristmasZone.Api.Features.Party;

/// <summary>
/// Party facts, ported from web/src/lib/features/party/partySeed.ts. The date and start time are confirmed; the party
/// counts as live until 3 AM. The Host moves them later from Admin (they're stored, not hard-coded). The budget and the
/// draw date are placeholders.
/// </summary>
public static class PartySeed
{
    public static PartyDetails Create() => new()
    {
        Name = "TheChristmasZone 2026",
        ShortName = "TCZ",
        Tagline = "One night. Twelve friends. Zero chill.",
        StartsAt = PartyNight.At(19, 0),
        EndsAt = PartyNight.At(3, 0),
        IsDateConfirmed = true,
        SecretSantaDrawOn = ManilaTime.At(2026, 12, 9, 20, 0),
        GiftsDueAt = PartyNight.At(22, 30),
        ExchangeAt = PartyNight.At(22, 45),
        AwardsRevealAt = PartyNight.At(23, 30),
        GiftBudget = "₱1,000",
        SecretSantaRules =
        [
            "Budget is ₱1,000 (placeholder). Thoughtful beats expensive.",
            "One gift, wrapped, with a name tag showing the receiver's name only.",
            "Bring it by 10:30 PM and leave it under the tree.",
            "Write your wishlist before the draw: it locks when the names are drawn.",
            "Keep your match secret until the exchange."
        ],
        SecretSantaState = SecretSantaState.NotDrawn
    };
}
