namespace TheChristmasZone.Api.Features.Tab;

/// <summary>The whole tab: the total, the fair share, and every member's line (in slug order).</summary>
/// <param name="FairShare">The total split evenly, rounded up to a whole peso: what the most anyone pays in an even split.</param>
public sealed record TabResult(int Total, int FairShare, IReadOnlyList<TabLine> Members);
