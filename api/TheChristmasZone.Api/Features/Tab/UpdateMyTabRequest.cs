namespace TheChristmasZone.Api.Features.Tab;

/// <summary>
/// <c>PUT /api/tab/me</c>: agree (or take back agreeing) to your number, and your tank. <see cref="TankAmount"/> is always
/// applied: send your current tank to keep it, a new amount to change it, or null for an even split.
/// </summary>
public sealed record UpdateMyTabRequest(bool Agreed, int? TankAmount);
