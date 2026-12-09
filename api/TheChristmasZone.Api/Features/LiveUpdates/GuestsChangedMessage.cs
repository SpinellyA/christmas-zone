namespace TheChristmasZone.Api.Features.LiveUpdates;

/// <summary>Whose guest-list entry changed (or was removed). Clients read <c>GET /api/participants</c> again.</summary>
public sealed record GuestsChangedMessage(string Slug);
