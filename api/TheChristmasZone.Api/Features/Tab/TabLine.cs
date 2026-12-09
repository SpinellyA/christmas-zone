namespace TheChristmasZone.Api.Features.Tab;

/// <summary>One member's numbers, in whole pesos.</summary>
/// <param name="Share">What they owe the tab in total.</param>
/// <param name="Fronted">What they already spent: the prices of the seats they claimed and didn't waive.</param>
/// <param name="Net">Share minus fronted. Positive: they pay the Host's pot. Negative: the Host pays them back.</param>
/// <param name="TankAmount">The tank they asked for, or null.</param>
/// <param name="TankActive">
/// False when their tank has fallen below the current fair share (the tab grew after they set it): then they simply
/// split evenly like everyone else until they set a new tank.
/// </param>
public sealed record TabLine(string Slug, int Share, int Fronted, int Net, int? TankAmount, bool TankActive);
