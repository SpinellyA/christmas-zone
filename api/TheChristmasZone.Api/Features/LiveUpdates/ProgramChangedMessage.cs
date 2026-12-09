namespace TheChristmasZone.Api.Features.LiveUpdates;

/// <summary>
/// Which event changed (added, edited, removed, or its bracket moved on). Null when several changed at once (the Host
/// reordered the program). Clients read <c>GET /api/events</c> again.
/// </summary>
public sealed record ProgramChangedMessage(string? Slug);
