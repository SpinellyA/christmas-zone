namespace TheChristmasZone.Api.Features.Participants;

/// <summary>A glow colour ready to store (<c>#rrggbb</c>, lower case), and whether it had to be brightened to get there.</summary>
public sealed record NormalizedGlowColor(string Color, bool WasBrightened);
