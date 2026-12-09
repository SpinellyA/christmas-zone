namespace TheChristmasZone.Api.Features.Results;

/// <summary>
/// One event's podium in <c>GET /api/game-results</c>. Kept in the frontend's old <c>GameResult</c> shape
/// (web/src/lib/features/leaderboard/gameResult.ts): <see cref="GameSlug"/> is the event's slug.
/// </summary>
public sealed record GameResultResponse(string GameSlug, IReadOnlyList<PodiumPlaceResponse> Placements);
