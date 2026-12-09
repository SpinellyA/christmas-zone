using TheChristmasZone.Api.Features.Participants;
using TheChristmasZone.Api.Features.Potluck;

namespace TheChristmasZone.Api.Tests.TestData;

/// <summary>
/// The test potluck table: three claimed seats (Andi's ham and Bea's hot chocolate on the tab, Drew's cookies waived)
/// and three open ones. The tab's total is ₱1,800, so with twelve joined friends the fair share is ₱150.
/// </summary>
public static class TestPotluck
{
    public const int Total = 1800;

    public static readonly (string Category, string Label, int Price, string Opener, string? Claimer, bool Waived)[] Seats =
    [
        ("Mains", "Baked ham", 1200, "andi", "andi", false),
        ("Mains", "Pancit", 0, "mika", null, false),
        ("Sides", "Lumpia", 0, "sky", null, false),
        ("Desserts", "Cookies, a lot", 300, "drew", "drew", true),
        ("Drinks", "Hot chocolate bar", 600, "bea", "bea", false),
        (PotluckCategories.IceAndUtilities, "Ice", 0, "andi", null, false)
    ];

    public static List<PotluckSlot> Create(IReadOnlyDictionary<string, Participant> participantsBySlug) =>
        Seats
            .Select((seat, index) => new PotluckSlot
            {
                Id = Guid.NewGuid(),
                Category = seat.Category,
                Label = seat.Label,
                Price = seat.Price,
                Position = index + 1,
                OpenedBy = participantsBySlug[seat.Opener],
                ClaimedBy = seat.Claimer is null ? null : participantsBySlug[seat.Claimer],
                Waived = seat.Waived
            })
            .ToList();
}
