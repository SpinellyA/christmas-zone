namespace TheChristmasZone.Api.Features.Info;

/// <summary>Matches the frontend's <c>InfoSection</c> type (web/src/lib/features/info/infoSection.ts).</summary>
public sealed record InfoSectionResponse(string Title, string Icon, string? Headline, IReadOnlyList<string> Points);
