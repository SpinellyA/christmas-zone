namespace TheChristmasZone.Api.Features.Tab;

/// <summary>A potluck seat as the tab sees it: its price, who claimed it (null while open), and whether they waived it.</summary>
public sealed record TabSeat(int Price, string? ClaimedBySlug, bool Waived)
{
    /// <summary>On the tab: claimed and not waived.</summary>
    public bool Counts => ClaimedBySlug is not null && !Waived;
}
