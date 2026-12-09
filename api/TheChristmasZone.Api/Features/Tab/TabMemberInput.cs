namespace TheChristmasZone.Api.Features.Tab;

/// <summary>Someone on the tab (a joined friend) and the tank they asked for, if any (whole pesos).</summary>
public sealed record TabMemberInput(string Slug, int? TankAmount);
