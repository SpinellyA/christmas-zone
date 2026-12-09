namespace TheChristmasZone.Api.Features.Party;

/// <summary><c>PUT /api/admin/party/dates</c>: when the party starts and ends (UTC).</summary>
public sealed record SetPartyDatesRequest(DateTimeOffset StartsAt, DateTimeOffset EndsAt);
