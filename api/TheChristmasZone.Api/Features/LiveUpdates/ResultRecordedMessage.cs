namespace TheChristmasZone.Api.Features.LiveUpdates;

/// <summary>Which event just got (or lost) a podium. Clients read the results and leaderboard again.</summary>
public sealed record ResultRecordedMessage(string GameSlug);
