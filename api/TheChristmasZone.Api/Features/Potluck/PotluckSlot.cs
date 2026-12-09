using TheChristmasZone.Api.Features.Participants;

namespace TheChristmasZone.Api.Features.Potluck;

/// <summary>
/// One seat at the potluck table: a dish (or ice, plates...) with a price. Any friend can open a seat; one person claims
/// it (they bring it, or pay for it). A claimer can <see cref="Waived">waive</see> the price: they cover it themselves,
/// so it stays out of The Tab.
/// </summary>
public class PotluckSlot
{
    public Guid Id { get; set; }

    /// <summary>One of <see cref="PotluckCategories.All"/>, e.g. "Mains" or "Ice &amp; Utilities".</summary>
    public required string Category { get; set; }

    /// <summary>What it is, e.g. "Lechon".</summary>
    public required string Label { get; set; }

    /// <summary>The cost in whole pesos (PHP), 0 or more. The claimer can update it to what it really cost.</summary>
    public int Price { get; set; }

    /// <summary>Where it appears within its category, starting at 1 (oldest first).</summary>
    public int Position { get; set; }

    /// <summary>Who opened the seat. Null for seats from before anyone could open one.</summary>
    public int? OpenedById { get; set; }
    public Participant? OpenedBy { get; set; }

    /// <summary>Null while the seat is open.</summary>
    public int? ClaimedById { get; set; }
    public Participant? ClaimedBy { get; set; }

    /// <summary>The claimer covers it themselves: it's left out of The Tab's total. False while open.</summary>
    public bool Waived { get; set; }
}
