using System.Linq.Expressions;

namespace TheChristmasZone.Api.Features.Potluck;

/// <summary>A potluck seat as the API sends it (friends only: prices are the group's business).</summary>
/// <param name="Price">Whole pesos (PHP).</param>
/// <param name="OpenedBySlug">Who opened it; null for seats from before anyone could.</param>
/// <param name="ClaimedBySlug">Null while open.</param>
/// <param name="Waived">The claimer covers it, so it's not on The Tab.</param>
public sealed record PotluckSlotResponse(
    Guid Id,
    string Category,
    string Label,
    int Price,
    string? OpenedBySlug,
    string? ClaimedBySlug,
    bool Waived)
{
    /// <summary>Builds the response inside the database query.</summary>
    public static readonly Expression<Func<PotluckSlot, PotluckSlotResponse>> FromSlot = slot =>
        new PotluckSlotResponse(
            slot.Id,
            slot.Category,
            slot.Label,
            slot.Price,
            slot.OpenedBy == null ? null : slot.OpenedBy.Slug,
            slot.ClaimedBy == null ? null : slot.ClaimedBy.Slug,
            slot.Waived);
}
