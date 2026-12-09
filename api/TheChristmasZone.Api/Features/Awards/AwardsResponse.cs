namespace TheChristmasZone.Api.Features.Awards;

/// <summary>The awards, whether they're still sealed, and when they unseal.</summary>
public sealed record AwardsResponse(bool IsSealed, DateTimeOffset RevealAt, IReadOnlyList<AwardResponse> Awards);
