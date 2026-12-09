namespace TheChristmasZone.Api.Features.Results;

/// <summary>Matches the frontend's <c>PodiumPlace</c> type (web/src/lib/features/leaderboard/gameResult.ts).</summary>
public sealed record PodiumPlaceResponse(int Place, IReadOnlyList<string> ParticipantSlugs, string? TeamName);
