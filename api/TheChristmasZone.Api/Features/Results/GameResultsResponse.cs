namespace TheChristmasZone.Api.Features.Results;

/// <summary>
/// Every recorded result, plus when the newest one was recorded (the frontend's
/// <c>GameResultService.lastUpdatedAt</c>). Null when nothing has been recorded yet.
/// </summary>
public sealed record GameResultsResponse(DateTimeOffset? LastUpdatedAt, IReadOnlyList<GameResultResponse> Results);
