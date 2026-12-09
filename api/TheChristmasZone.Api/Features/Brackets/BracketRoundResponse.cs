namespace TheChristmasZone.Api.Features.Brackets;

/// <summary>One round of a bracket, e.g. "Semi-finals", with its matches top to bottom.</summary>
public sealed record BracketRoundResponse(int Round, string Name, IReadOnlyList<BracketMatchResponse> Matches);
