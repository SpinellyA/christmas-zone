namespace TheChristmasZone.Api.Features.Awards;

/// <summary>
/// Matches the frontend's <c>Award</c> type (web/src/lib/features/awards/award.ts). While sealed, only the name is
/// sent: the description and the winner are null.
/// </summary>
public sealed record AwardResponse(string Name, string? Description, string? WinnerSlug);
