namespace TheChristmasZone.Api.Features.Activities;

/// <summary>The body of <c>POST /api/activity-ideas</c>. Who suggested it comes from the session token.</summary>
public sealed record SuggestActivityRequest(string Title, ActivityKind Kind, string? Details, bool IsAnonymous = false);
