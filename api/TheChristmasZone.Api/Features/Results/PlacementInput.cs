namespace TheChristmasZone.Api.Features.Results;

/// <summary>One podium place as the Host sends it: the place, who's on it, and the team's name for team games.</summary>
public sealed record PlacementInput(int Place, IReadOnlyList<string> ParticipantSlugs, string? TeamName);
