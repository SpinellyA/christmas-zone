namespace TheChristmasZone.Api.Features.Tab;

/// <summary>A friend's saved tab settings, read by slug (see <see cref="TabEntry"/>).</summary>
public sealed record TabEntryState(string Slug, int? TankAmount, int? AgreedNet, bool IsPaid)
{
    public TabStatus Status => IsPaid ? TabStatus.Paid : AgreedNet is null ? TabStatus.Pending : TabStatus.Agreed;
}
