namespace TheChristmasZone.Api.Features.Events;

/// <summary><c>PUT /api/admin/events/order</c>: every event's slug, once each, in the order the Host wants.</summary>
public sealed record ReorderEventsRequest(IReadOnlyList<string> Slugs);
